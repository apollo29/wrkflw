<?php

declare(strict_types=1);

namespace WorkflowEngine\Laravel\Tests;

use Illuminate\Contracts\Config\Repository;
use Illuminate\Database\Query\Builder;
use Illuminate\Log\Events\MessageLogged;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Event;
use Illuminate\Support\Facades\Schema;
use WorkflowEngine\Contracts\ApprovalListenerInterface;
use WorkflowEngine\Laravel\Storage\StorageLocatorInterface;
use WorkflowEngine\Laravel\Storage\StorageSwitch;
use WorkflowEngine\Laravel\Storage\WorkflowStorage;
use WorkflowEngine\Laravel\Tests\Support\RecordingAction;
use WorkflowEngine\Laravel\Tests\Support\StorageListener;
use WorkflowEngine\Laravel\Tests\Support\TenantLocator;
use WorkflowEngine\Persistence\Schema\Migrations;
use WorkflowEngine\Persistence\SchemaMigrator;

/** Tabellen über `php artisan migrate` oder `wrkflw:migrate`, je Mandant mit eigenem Präfix. */
final class StorageTest extends TestCase
{
    /** Eine neue Migration der Engine braucht eine Datei im Paket, in derselben Reihenfolge. */
    public function testEveryMigrationOfTheEngineHasAFile(): void
    {
        $files = glob(__DIR__ . '/../database/migrations/*.php') ?: [];
        $names = [];
        foreach ($files as $file) {
            self::assertSame(1, preg_match("/class \\('([^']+)'\\)/", (string) file_get_contents($file), $m), $file);
            $names[] = $m[1];
        }

        self::assertSame(Migrations::names(), $names);
    }

    public function testMigrateCreatesTheTablesOnceAndAgreesWithTheEngine(): void
    {
        self::assertTrue(Schema::hasTable('wf_instance'));
        self::assertSame([], (new SchemaMigrator($this->db()))->pending());
        self::assertStringContainsString('Nothing to migrate', $this->artisanOk('migrate'));
        self::assertStringContainsString('neuesten Stand', $this->artisanOk('wrkflw:migrate'));
    }

    public function testARollbackKeepsTheData(): void
    {
        $this->define('kurz', ['ende' => ['type' => 'automatic']]);
        $id = $this->engine()->start('kurz')->id;

        $this->artisanOk('migrate:rollback');
        self::assertNotNull($this->saved($id));
        $this->artisanOk('migrate');
        self::assertNotNull($this->saved($id));
    }

    /** Welche Abläufe das Update auf 4.1 auf «Inaktiv» stellt, steht im Kanal `log.channel` (#108). */
    public function testMigrateReportsSwitchedOffDraftsInTheLog(): void
    {
        $this->artisanOk('migrate');
        $table = static fn (string $name): Builder => DB::connection()->table("wf_{$name}");
        /** @var \ArrayObject<int, mixed> $seen */
        $seen = new \ArrayObject();
        Event::listen(MessageLogged::class, static function (MessageLogged $e) use ($seen): void {
            $seen->append([$e->level, $e->message, $e->context]);
        });
        foreach (['migrate', 'wrkflw:migrate'] as $command) {
            $table('definition')->delete();
            foreach ([[1, 'active', 0], [2, 'draft', 1]] as [$version, $status, $active]) {
                $table('definition')->insert([
                    'id' => 'alt', 'version' => $version, 'name' => 'Alt', 'definition' => '{}', 'status' => $status, 'active' => $active,
                    'created_at' => '2026-01-01 00:00:00', 'updated_at' => '2026-01-01 00:00:00',
                ]);
            }
            $table('schema_version')->where('name', '4.1.0-001-draft-off')->delete();
            DB::table('migrations')->where('migration', 'like', '%draft_off')->delete();
            $seen->exchangeArray([]);

            $this->artisanOk($command);

            self::assertSame([['warning', 'workflow.draft_switched_off', ['definitionId' => 'alt', 'version' => 2]]], $seen->getArrayCopy(), $command);
        }
    }

    public function testMigrateUsesTheConfiguredPrefix(): void
    {
        $this->laravel()->make(Repository::class)->set('wrkflw.storage.prefix', 'flow_');
        $this->laravel()->forgetScopedInstances();
        $this->artisanOk('migrate:fresh');

        self::assertTrue(Schema::hasTable('flow_instance'));
        self::assertFalse(Schema::hasTable('wf_instance'));
    }

    public function testMigrateFollowsTheDatabaseOption(): void
    {
        $this->artisanOk('migrate --database=andere');

        self::assertTrue(Schema::connection('andere')->hasTable('wf_instance'));
    }

    public function testCommandsTakeAPrefixPerTenant(): void
    {
        self::assertStringContainsString('angelegt', $this->artisanOk('wrkflw:migrate --prefix=b_'));
        $this->define('warten', self::waiting());
        $this->service(StorageSwitch::class)->using(null, 'b_', function (): void {
            $this->define('warten', self::waiting());
            $this->engine()->start('warten');
        });
        self::assertSame(0, DB::table('wf_instance')->count());
        self::assertSame(1, DB::table('b_instance')->count());

        $this->travel(2)->minutes();
        self::assertStringContainsString('geweckt: 0', $this->artisanOk('wrkflw:run'));
        self::assertStringContainsString('geweckt: 1', $this->artisanOk('wrkflw:run --prefix=b_'));
        self::assertSame(['arbeit'], RecordingAction::$calls);
    }

    public function testASwitchEndsEvenAfterAnException(): void
    {
        $switch = $this->service(StorageSwitch::class);
        $this->artisanOk('wrkflw:migrate --prefix=b_');
        try {
            $switch->using(null, 'b_', function () use ($switch): void {
                $this->define('b', ['ende' => []]);
                $switch->using(null, 'wf_', fn () => $this->define('a', ['ende' => []]));
                $this->define('b2', ['ende' => []]);

                throw new \DomainException();
            });
        } catch (\DomainException) {
        }
        $this->define('a2', ['ende' => []]);

        self::assertSame(['a', 'a2'], DB::table('wf_definition')->orderBy('id')->pluck('id')->all());
        self::assertSame(['b', 'b2'], DB::table('b_definition')->orderBy('id')->pluck('id')->all());
    }

    /** Eine Bindung der Host-App, die an der Ablage hängt, wechselt mit. */
    public function testTheApprovalListenerFollowsTheSwitch(): void
    {
        $this->laravel()->scoped(ApprovalListenerInterface::class, StorageListener::class);
        StorageListener::$prefixes = [];
        $switch = $this->service(StorageSwitch::class);
        foreach (['a_', 'b_'] as $prefix) {
            $switch->using(null, $prefix, function () use ($prefix): void {
                $this->artisanOk("wrkflw:migrate --prefix={$prefix}");
                $this->define('antrag', ['ok' => ['type' => 'approval', 'role' => 'leitung', 'transitions' => [['to' => 'ende']]], 'ende' => []]);
                $this->engine()->start('antrag');
            });
        }

        self::assertSame(['a_', 'b_'], StorageListener::$prefixes);
    }

    /** Ein fertiges Objekt der Host-App hat keine Bindung, aus der es neu entstünde. */
    public function testAFinishedListenerSurvivesTheSwitch(): void
    {
        $listener = new StorageListener($this->service(WorkflowStorage::class));
        $this->laravel()->instance(ApprovalListenerInterface::class, $listener);
        $this->service(StorageSwitch::class)->using(null, 'b_', function () use ($listener): void {
            self::assertSame($listener, $this->service(ApprovalListenerInterface::class));
        });

        self::assertSame($listener, $this->service(ApprovalListenerInterface::class));
    }

    public function testALocatorOfTheAppChoosesPerRequest(): void
    {
        $this->laravel()->make(Repository::class)->set('wrkflw.storage.locator', TenantLocator::class);
        foreach (['a_', 'b_'] as $prefix) {
            TenantLocator::$prefix = $prefix;
            $this->laravel()->forgetScopedInstances(); // so beginnt Octane eine Anfrage
            $this->artisanOk('wrkflw:migrate');
            $this->define("von_{$prefix}", ['ende' => []]);
        }

        self::assertInstanceOf(TenantLocator::class, $this->service(StorageLocatorInterface::class));
        self::assertSame(['von_a_'], DB::table('a_definition')->pluck('id')->all());
        self::assertSame(['von_b_'], DB::table('b_definition')->pluck('id')->all());
    }

    /**
     * @return array<string, mixed>
     */
    private static function waiting(): array
    {
        return [
            'pause' => ['type' => 'timer', 'delaySeconds' => 60, 'transitions' => [['to' => 'arbeit']]],
            'arbeit' => ['type' => 'automatic', 'action' => 'merken', 'transitions' => [['to' => 'ende']]],
            'ende' => ['type' => 'automatic'],
        ];
    }
}
