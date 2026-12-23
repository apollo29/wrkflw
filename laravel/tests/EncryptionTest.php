<?php

declare(strict_types=1);

namespace WorkflowEngine\Laravel\Tests;

use Illuminate\Contracts\Config\Repository;
use Illuminate\Encryption\Encrypter;
use Illuminate\Support\Facades\DB;
use WorkflowEngine\Contracts\ApprovalRepositoryInterface;
use WorkflowEngine\Contracts\AuditLogInterface;
use WorkflowEngine\Contracts\ContentCipherInterface;
use WorkflowEngine\Contracts\ContentPurpose;
use WorkflowEngine\Contracts\PublicationRepositoryInterface;
use WorkflowEngine\Contracts\TaskRepositoryInterface;
use WorkflowEngine\Exception\ContentCipherException;
use WorkflowEngine\Laravel\Storage\StorageSwitch;
use WorkflowEngine\Laravel\Tests\Support\BossApprovers;
use WorkflowEngine\Publication\Publication;
use WorkflowEngine\Rest\Actor;

/** Verschlüsselte Inhalte mit `storage.encrypt` (ADR 22). */
final class EncryptionTest extends TestCase
{
    private const string CIPHER = 'AES-256-CBC';

    public function testItIsOffByDefault(): void
    {
        $id = $this->start();

        self::assertStringContainsString('GEHEIM', $this->raw());
        self::assertSame('GEHEIM', $this->saved($id)?->context['name'] ?? null);
    }

    public function testEveryStorageOfThePackageEncrypts(): void
    {
        $this->encrypt();
        $this->laravel()->make(Repository::class)->set('wrkflw.approvers', BossApprovers::class);
        $id = $this->start();
        $this->engine()->handleEvent($id, 'weiter', ['iban' => 'GEHEIM-iban'], actor: new Actor('user:7', 'Alex'));
        $approvals = $this->service(ApprovalRepositoryInterface::class);
        $this->engine()->approve($approvals->approvalsOf($id)[0]->id, new Actor('chef', 'Kim'), 'GEHEIM-kommentar');
        $publications = $this->service(PublicationRepositoryInterface::class);
        $publications->savePublication(new Publication('a', 'antrag', 'A', '', true, null, ['name' => 'GEHEIM'], []));

        $this->define('aufgaben', ['a' => ['type' => 'tasks', 'tasks' => [['key' => 'k', 'title' => 'T', 'role' => 'leitung']]]]);
        $tasks = $this->service(TaskRepositoryInterface::class);
        $task = $tasks->tasksOf($this->engine()->start('aufgaben')->id)[0]->id;
        $this->engine()->completeTask($task, new Actor('chef', 'Kim'), 'GEHEIM-aufgabe');

        self::assertStringNotContainsString('GEHEIM', $this->raw());
        self::assertSame('GEHEIM-aufgabe', $tasks->findTask($task)?->comment);
        self::assertSame(['name' => 'GEHEIM', 'iban' => 'GEHEIM-iban'], $this->saved($id)?->publicContext());
        self::assertSame('GEHEIM-kommentar', $approvals->approvalsOf($id)[0]->comment);
        self::assertSame('GEHEIM-kommentar', $this->service(AuditLogInterface::class)->entries('approval')[0]->detail['comment'] ?? null);
        self::assertSame(['name' => 'GEHEIM'], $publications->findPublication('a')?->fixedInputs);

        self::assertStringContainsString('1 gestartete Durchläufe', $this->artisanOk('wrkflw:forget user:7'));
        self::assertStringNotContainsString('GEHEIM', $this->raw());
        self::assertStringNotContainsString('user:7', $this->raw());
    }

    public function testAfterAKeyChangeThePreviousKeyStillReads(): void
    {
        $old = random_bytes(32);
        $this->encrypt(new Encrypter($old, self::CIPHER));
        $id = $this->start();

        $new = random_bytes(32);
        $this->encrypt((new Encrypter($new, self::CIPHER))->previousKeys([$old]));
        self::assertSame('GEHEIM', $this->saved($id)?->context['name'] ?? null);
        self::assertStringContainsString('APP_PREVIOUS_KEYS', $this->artisanOk('wrkflw:rotate-secrets'));

        $this->encrypt(new Encrypter($new, self::CIPHER));
        $this->expectException(ContentCipherException::class);
        $this->saved($id);
    }

    /** Ein Inhalt, den jemand in einen anderen Durchlauf kopiert, gilt dort nicht. */
    public function testACopiedContentIsRefused(): void
    {
        $this->encrypt();
        $from = $this->start();
        $to = $this->start();
        DB::table('wf_instance')->where('id', $to)->update(['context' => DB::table('wf_instance')->where('id', $from)->value('context')]);

        self::assertSame('GEHEIM', $this->saved($from)?->context['name'] ?? null);
        $this->expectException(ContentCipherException::class);
        $this->saved($to);
    }

    public function testTheRotationHintAppearsOnlyWithEncryption(): void
    {
        self::assertStringNotContainsString('APP_PREVIOUS_KEYS', $this->artisanOk('wrkflw:rotate-secrets'));
    }

    /** Eine eigene Bindung gilt ohne Schalter und wechselt mit dem Mandanten. */
    public function testAnOwnCipherOfTheApp(): void
    {
        $this->artisanOk('wrkflw:migrate --prefix=b_');
        $made = 0;
        $this->laravel()->scoped(ContentCipherInterface::class, static function () use (&$made): ContentCipherInterface {
            return new readonly class ('schluessel' . ++$made) implements ContentCipherInterface {
                public function __construct(private string $name)
                {
                }

                public function seal(string $plaintext, ContentPurpose $purpose): string
                {
                    return "{$this->name}." . base64_encode($plaintext);
                }

                public function open(string $sealed, ContentPurpose $purpose): string
                {
                    return (string) base64_decode(explode('.', $sealed)[1], true);
                }
            };
        });
        $this->start();
        self::assertStringContainsString('wf-sealed:1:schluessel1.', $this->raw());

        $this->service(StorageSwitch::class)->using(null, 'b_', fn (): string => $this->start());
        self::assertStringContainsString('wf-sealed:1:schluessel2.', $this->raw('b_'));
    }

    private function encrypt(?Encrypter $encrypter = null): void
    {
        $this->laravel()->make(Repository::class)->set('wrkflw.storage.encrypt', true);
        if ($encrypter !== null) {
            $this->laravel()->instance('encrypter', $encrypter);
        }
        $this->laravel()->forgetScopedInstances();
    }

    private function start(): string
    {
        $this->define('antrag', [
            'eingabe' => ['type' => 'interactive', 'ui' => ['fields' => [['name' => 'iban', 'label' => 'IBAN']]], 'transitions' => [['to' => 'freigabe', 'event' => 'weiter']]],
            'freigabe' => ['type' => 'approval', 'role' => 'leitung', 'transitions' => [['to' => 'ende']]],
            'ende' => [],
        ]);

        return $this->engine()->start('antrag', ['name' => 'GEHEIM'], startedBy: new Actor('user:7', 'Alex'))->id;
    }

    /** Alle Tabellen der Engine, wie sie in der Datenbank stehen. */
    private function raw(string $prefix = 'wf_'): string
    {
        $schema = $this->db()->getSchemaBuilder();
        $rows = [];
        foreach ($schema->getTableListing($schema->getCurrentSchemaName(), schemaQualified: false) as $table) {
            if (str_starts_with($table, $prefix)) {
                $rows[$table] = DB::table($table)->get();
            }
        }

        return json_encode($rows, JSON_THROW_ON_ERROR | JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE);
    }
}
