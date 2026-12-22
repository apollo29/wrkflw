<?php

declare(strict_types=1);

/*
 * Demo-Host-App: verdrahtet die Engine so, wie es eine echte Anwendung täte, aber nur mit
 * Bordmitteln der Library. Wird von `demo/api.php` (HTTP), `demo/host/index.php`
 * (Seiten ohne Framework) und `demo/seed.php` benutzt.
 *
 * Umgebung:
 *   WF_DB_DSN, WF_DB_USER, WF_DB_PASS   Datenbank (Standard: lokale MariaDB, `workflow_demo`)
 *   WF_TABLE_PREFIX                     Präfix der Tabellen (Standard `wf_`)
 *   WF_SECRET_KEY                       Schlüssel für Zugangsdaten (Demo-Standard, wenn leer)
 *   WF_DEMO_MAIL_LOG                    Datei, in die «gesendete» Mails geschrieben werden
 *
 * Nicht Teil der Library: die Engine kennt keine Host-App (ADR 1).
 */

use Illuminate\Database\Connection;
use WorkflowEngine\Action\ActionRegistry;
use WorkflowEngine\Action\ApiCallAction;
use WorkflowEngine\Action\CheckDataAction;
use WorkflowEngine\Action\OtpRequestAction;
use WorkflowEngine\Action\OtpVerifyAction;
use WorkflowEngine\Action\SendEmailAction;
use WorkflowEngine\Action\SubWorkflowAction;
use WorkflowEngine\Action\WriteDataAction;
use WorkflowEngine\Api\ApiServices;
use WorkflowEngine\Api\DataSources;
use WorkflowEngine\Api\Publications;
use WorkflowEngine\Approval\ApprovalGate;
use WorkflowEngine\Contracts\ApproverResolverInterface;
use WorkflowEngine\Contracts\EmailMessage;
use WorkflowEngine\Contracts\MailerInterface;
use WorkflowEngine\Contracts\UploadHandler;
use WorkflowEngine\Contracts\UploadHandlerCatalogInterface;
use WorkflowEngine\Definition\DefinitionValidator;
use WorkflowEngine\Definition\KnownActionRule;
use WorkflowEngine\Engine\PlaceholderRenderer;
use WorkflowEngine\Engine\SymfonyExpressionEvaluator;
use WorkflowEngine\Engine\SystemClock;
use WorkflowEngine\Engine\WorkflowEngine;
use WorkflowEngine\Model\DataCatalog;
use WorkflowEngine\Model\DataGateway;
use WorkflowEngine\Model\DataModel;
use WorkflowEngine\Model\DataModelRegistry;
use WorkflowEngine\Model\DataModelStepRule;
use WorkflowEngine\Model\StaticDataModelSource;
use WorkflowEngine\Persistence\DatabaseApprovalRepository;
use WorkflowEngine\Persistence\DatabaseConnection;
use WorkflowEngine\Persistence\DatabaseDataSourceStore;
use WorkflowEngine\Persistence\DatabaseOtpThrottle;
use WorkflowEngine\Persistence\DatabasePublicationRepository;
use WorkflowEngine\Persistence\DatabaseTablePersistence;
use WorkflowEngine\Persistence\DatabaseTemplateRepository;
use WorkflowEngine\Persistence\DatabaseWorkflowRepository;
use WorkflowEngine\Persistence\PersistenceRegistry;
use WorkflowEngine\Persistence\Schema\TableNames;
use WorkflowEngine\Publication\PublicationAdmin;
use WorkflowEngine\Rest\Actor;
use WorkflowEngine\Rest\ApiCallStepRule;
use WorkflowEngine\Rest\DataSourceAdmin;
use WorkflowEngine\Rest\RestClient;
use WorkflowEngine\Rest\RestDataModelSource;
use WorkflowEngine\Rest\RestOptions;
use WorkflowEngine\Rest\RestPersistence;
use WorkflowEngine\Security\SafeHttpClient;
use WorkflowEngine\Security\SodiumSecretStore;
use WorkflowEngine\Security\UrlGuard;

require_once dirname(__DIR__) . '/vendor/autoload.php';

/** Demo-Mailer: hängt jede Mail als JSON-Zeile an eine Datei an. */
final class DemoFileMailer implements MailerInterface
{
    public function __construct(private readonly string $file)
    {
    }

    public function send(EmailMessage $message): void
    {
        $line = json_encode([
            'at' => date(DATE_ATOM),
            'to' => $message->to,
            'subject' => $message->subject,
            'body' => $message->body,
        ], JSON_UNESCAPED_UNICODE | JSON_THROW_ON_ERROR);
        file_put_contents($this->file, $line . PHP_EOL, FILE_APPEND | LOCK_EX);
    }
}

/** Rollen für Freigaben. Eine echte Host-App liest sie aus ihrer Benutzerverwaltung. */
final class DemoApprovers implements ApproverResolverInterface
{
    /** @var array<string, array{name: string, roles: list<string>, admin: bool}> nach Actor-ID */
    public const array PEOPLE = [
        'team' => ['name' => 'Alex (Team)', 'roles' => [], 'admin' => false],
        'leitung' => ['name' => 'Kim (Leitung)', 'roles' => ['leitung'], 'admin' => false],
        'finanzen' => ['name' => 'Robin (Finanzen)', 'roles' => ['finanzen'], 'admin' => false],
        'admin' => ['name' => 'Sascha (Administration)', 'roles' => [], 'admin' => true],
    ];

    public function rolesOf(Actor $actor): array
    {
        return self::PEOPLE[$actor->id]['roles'] ?? [];
    }

    public function isSamePerson(string $actorId, string $otherActorId): bool
    {
        return false; // Jede Person der Demo hat genau eine ID.
    }
}

/**
 * @return array{db: Connection, names: TableNames, services: ApiServices, repo: DatabaseWorkflowRepository, templates: DatabaseTemplateRepository, store: DatabaseDataSourceStore, secrets: SodiumSecretStore, mailLog: string}
 */
function wf_demo_services(): array
{
    $env = static fn (string $name, string $default = ''): string => is_string($v = getenv($name)) && $v !== '' ? $v : $default;

    $db = DatabaseConnection::fromDsn(
        $env('WF_DB_DSN', 'mysql:host=127.0.0.1;port=3306;dbname=workflow_demo;charset=utf8mb4'),
        $env('WF_DB_USER', 'root'),
        $env('WF_DB_PASS', 'root'),
    );
    $names = new TableNames($env('WF_TABLE_PREFIX', TableNames::DEFAULT_PREFIX));
    // Nur für die Demo: ein fester Schlüssel, damit sie ohne Einrichtung läuft.
    $key = $env('WF_SECRET_KEY', base64_encode(str_repeat('d', SODIUM_CRYPTO_SECRETBOX_KEYBYTES)));
    $secrets = new SodiumSecretStore($key);
    $mailLog = $env('WF_DEMO_MAIL_LOG', sys_get_temp_dir() . '/wrkflw-demo-mails.jsonl');

    $clock = new SystemClock();
    $repo = new DatabaseWorkflowRepository($db, $clock, names: $names);
    $templates = new DatabaseTemplateRepository($db, $names);
    $store = new DatabaseDataSourceStore($db, $clock, $names);
    $expressions = new SymfonyExpressionEvaluator($clock);
    $renderer = new PlaceholderRenderer($clock);
    $options = new RestOptions();
    $http = new SafeHttpClient(null, new UrlGuard(), $options);

    // Das Datenmodell der Host-App: Anträge in der Demo-Tabelle `demo_antraege`.
    $antrag = DataModel::define('antrag', 'Anträge')
        ->source('demo_antraege')
        ->text('status', 'Status')->writable()
        ->number('betrag', 'Betrag')
        ->text('mail', 'E-Mail')
        ->date('geprueft_am', 'Geprüft am')->writable()
        ->subset(['archiviert' => 0])
        ->updatable()
        ->build();
    $registry = new DataModelRegistry([new StaticDataModelSource([$antrag]), new RestDataModelSource($store, $options)]);
    $gateway = new DataGateway($registry, new PersistenceRegistry([
        'db' => new DatabaseTablePersistence($db),
        'rest' => new RestPersistence($http, $store, $store, $secrets, $options),
    ]));

    $actions = new ActionRegistry();
    // Freigaben (ADR 18): alles auf derselben Verbindung, damit ein Entscheid ganz oder gar nicht gilt.
    $approvals = new ApprovalGate(new DatabaseApprovalRepository($db, $clock, $names), new DemoApprovers(), $store);
    $engine = new WorkflowEngine($repo, $actions, $expressions, $clock, approvals: $approvals);
    $actions->register('send_email', new SendEmailAction(new DemoFileMailer($mailLog), $templates, $renderer));
    $actions->register('start_workflow', new SubWorkflowAction(static fn (): WorkflowEngine => $engine, $renderer));
    $actions->register('check_data', new CheckDataAction($gateway, $renderer));
    $actions->register('write_data', new WriteDataAction($gateway, $renderer, $expressions));
    $actions->register('otp_request', new OtpRequestAction($gateway, new DemoFileMailer($mailLog), $templates, $renderer, $clock, new DatabaseOtpThrottle($db, $names)));
    $actions->register('otp_verify', new OtpVerifyAction($gateway, $clock));
    // API-Aufruf (ADR 14): Endpunkte aus «Datenquellen → Endpunkte».
    $actions->register('api_call', new ApiCallAction($store, $store, new RestClient($http, $secrets), $renderer, $options));

    $admin = new DataSourceAdmin($store, $store, $store, $store, $secrets, new UrlGuard(), $http, $registry, $gateway, $repo, $repo, $options, $clock, endpoints: $store);
    $publications = new DatabasePublicationRepository($db, $clock, $names);

    $services = new ApiServices(
        engine: $engine,
        workflows: $repo,
        definitions: $repo,
        instances: $repo,
        templates: $templates,
        validator: new DefinitionValidator($expressions, [new KnownActionRule($actions), new DataModelStepRule($registry), new ApiCallStepRule($store)]),
        actions: $actions,
        catalog: new DataCatalog($registry),
        uploadHandlers: new class () implements UploadHandlerCatalogInterface {
            public function handlers(): array
            {
                return [new UploadHandler('pdf_max_5mb', 'PDF bis 5 MB', 'Nur PDF-Dateien bis 5 MB.')];
            }
        },
        dataSources: new DataSources($admin, $store, $store, $store, $store, $store),
        // Veröffentlichungen: nur die Verwaltung; den öffentlichen Start baut die Host-App.
        publications: new Publications(new PublicationAdmin($publications, $repo), $publications, $env('WF_DEMO_PUBLIC_URL', 'http://localhost:4200/w/')),
    );

    return ['db' => $db, 'names' => $names, 'services' => $services, 'repo' => $repo, 'templates' => $templates, 'store' => $store, 'secrets' => $secrets, 'mailLog' => $mailLog];
}
