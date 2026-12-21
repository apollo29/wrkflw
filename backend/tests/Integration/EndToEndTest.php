<?php

declare(strict_types=1);

namespace WorkflowEngine\Tests\Integration;

use Illuminate\Database\Schema\Blueprint;
use WorkflowEngine\Action\ActionRegistry;
use WorkflowEngine\Action\CheckDataAction;
use WorkflowEngine\Action\OtpRequestAction;
use WorkflowEngine\Action\OtpVerifyAction;
use WorkflowEngine\Action\SendEmailAction;
use WorkflowEngine\Action\SubWorkflowAction;
use WorkflowEngine\Action\WriteDataAction;
use WorkflowEngine\Contracts\Template;
use WorkflowEngine\Contracts\TemplateType;
use WorkflowEngine\Definition\DefinitionParser;
use WorkflowEngine\Definition\DefinitionStatus;
use WorkflowEngine\Definition\DefinitionValidator;
use WorkflowEngine\Definition\KnownActionRule;
use WorkflowEngine\Engine\PlaceholderRenderer;
use WorkflowEngine\Engine\SymfonyExpressionEvaluator;
use WorkflowEngine\Engine\WorkflowEngine;
use WorkflowEngine\Engine\WorkflowRunner;
use WorkflowEngine\Instance\InstanceStatus;
use WorkflowEngine\Model\DataGateway;
use WorkflowEngine\Model\DataModel;
use WorkflowEngine\Model\DataModelRegistry;
use WorkflowEngine\Model\DataModelStepRule;
use WorkflowEngine\Model\StaticDataModelSource;
use WorkflowEngine\Persistence\DatabaseOtpThrottle;
use WorkflowEngine\Persistence\DatabaseTablePersistence;
use WorkflowEngine\Persistence\DatabaseTemplateRepository;
use WorkflowEngine\Persistence\DatabaseTriggerLock;
use WorkflowEngine\Persistence\DatabaseWorkflowRepository;
use WorkflowEngine\Persistence\PersistenceRegistry;
use WorkflowEngine\Tests\Support\ArrayMailer;
use WorkflowEngine\Tests\Support\FrozenClock;
use WorkflowEngine\Tests\Support\IntegrationTestCase;

/**
 * Der Beispielablauf aus 9.13 gegen echtes MariaDB: Ablage, Datenmodell auf einer
 * Host-Tabelle, Vorlagen und Hintergrundlauf.
 */
final class EndToEndTest extends IntegrationTestCase
{
    private FrozenClock $clock;

    private DatabaseWorkflowRepository $repo;

    private ArrayMailer $mailer;

    private WorkflowEngine $engine;

    private WorkflowRunner $runner;

    protected function setUp(): void
    {
        parent::setUp();
        $db = $this->connection();
        $this->schema()->create('antrag', static function (Blueprint $t): void {
            $t->string('id', 20)->primary();
            $t->string('status', 40)->nullable();
            $t->integer('betrag')->nullable();
            $t->string('mail', 200)->nullable();
            $t->date('geprueft_am')->nullable();
            $t->boolean('archiviert')->default(false);
        });
        $db->table('antrag')->insert([
            ['id' => 'A-1024', 'status' => 'offen', 'betrag' => 1250, 'mail' => 'p@example.org', 'geprueft_am' => null, 'archiviert' => 0],
            ['id' => 'A-1', 'status' => 'offen', 'betrag' => 500, 'mail' => 'k@example.org', 'geprueft_am' => null, 'archiviert' => 0],
        ]);

        $this->clock = new FrozenClock('2026-10-31 09:00:00');
        $this->repo = new DatabaseWorkflowRepository($db, $this->clock);
        $templates = new DatabaseTemplateRepository($db);
        $templates->saveTemplate(new Template('antrag-ok', 'Antrag bestätigt', TemplateType::Email, 'Ihr Antrag {{antrag_id}} ist freigegeben', 'Betrag {{antrag_betrag}}'));

        $model = DataModel::define('antrag', 'Anträge')
            ->text('status', 'Status')->writable()
            ->number('betrag', 'Betrag')
            ->text('mail', 'E-Mail')
            ->date('geprueft_am', 'Geprüft am')->writable()
            ->subset(['archiviert' => 0])
            ->updatable()
            ->build();
        $models = new DataModelRegistry([new StaticDataModelSource([$model])]);
        $data = new DataGateway($models, new PersistenceRegistry(['db' => new DatabaseTablePersistence($db)]));

        $expressions = new SymfonyExpressionEvaluator($this->clock);
        $renderer = new PlaceholderRenderer($this->clock);
        $actions = new ActionRegistry();
        $this->mailer = new ArrayMailer();
        $this->engine = new WorkflowEngine($this->repo, $actions, $expressions, $this->clock);
        $actions->register('send_email', new SendEmailAction($this->mailer, $templates, $renderer));
        $actions->register('start_workflow', new SubWorkflowAction(fn (): WorkflowEngine => $this->engine, $renderer));
        $actions->register('check_data', new CheckDataAction($data, $renderer));
        $actions->register('write_data', new WriteDataAction($data, $renderer, $expressions));
        $actions->register('otp_request', new OtpRequestAction($data, $this->mailer, $templates, $renderer, $this->clock, new DatabaseOtpThrottle($db)));
        $actions->register('otp_verify', new OtpVerifyAction($data, $this->clock));
        $this->runner = new WorkflowRunner($this->engine, $this->repo, new DatabaseTriggerLock($db), $this->clock);

        $validator = new DefinitionValidator($expressions, [new KnownActionRule($actions), new DataModelStepRule($models)]);
        foreach ([
            DefinitionParser::fromJson((string) file_get_contents(dirname(__DIR__) . '/Fixtures/antrag-pruefung.json')),
            DefinitionParser::fromArray(['id' => 'archivierung', 'startStep' => 'archivieren', 'steps' => ['archivieren' => []]]),
        ] as $definition) {
            $validator->validate($definition);
            $this->repo->save($definition, DefinitionStatus::Active);
        }
    }

    public function testReviewPathEndToEnd(): void
    {
        $instance = $this->engine->start('antrag-pruefung', ['antrag_id' => 'A-1024']);
        self::assertSame('pruefen', $this->repo->findInstance($instance->id)?->currentStep);

        $this->engine->handleEvent($instance->id, 'submit', ['bemerkung' => 'passt'], 'klick-1');
        $this->engine->handleEvent($instance->id, 'submit', ['bemerkung' => 'doppelt'], 'klick-1');

        $done = $this->repo->findInstance($instance->id);
        self::assertSame(InstanceStatus::Completed, $done->status);
        self::assertSame('passt', $done->context['bemerkung']);
        self::assertSame(['freigegeben', '2026-10-31'], $this->antrag('A-1024'));
        self::assertSame('Ihr Antrag A-1024 ist freigegeben', $this->mailer->last()->subject);
        self::assertSame(2, $this->repo->listDefinitions()[0]->totalInstances + $this->repo->listDefinitions()[1]->totalInstances);
    }

    public function testTimerPathContinuesThroughTheRunner(): void
    {
        $instance = $this->engine->start('antrag-pruefung', ['antrag_id' => 'A-1']);
        self::assertSame(InstanceStatus::WaitingTimer, $this->repo->findInstance($instance->id)?->status);

        $this->clock->advance('+23 hours');
        self::assertSame(0, $this->runner->tick()->woken);

        $this->clock->advance('+1 hour');
        $stats = $this->runner->tick();

        self::assertSame(1, $stats->woken);
        self::assertSame(InstanceStatus::Completed, $this->repo->findInstance($instance->id)?->status);
        self::assertSame(['freigegeben', '2026-11-01'], $this->antrag('A-1'));
    }

    /**
     * @return array{mixed, mixed}
     */
    private function antrag(string $id): array
    {
        $row = $this->connection()->table('antrag')->where('id', $id)->first(['status', 'geprueft_am']);
        self::assertNotNull($row);

        return [$row->status, $row->geprueft_am];
    }
}
