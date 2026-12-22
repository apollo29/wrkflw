<?php

declare(strict_types=1);

namespace WorkflowEngine\Laravel\Tests;

use Illuminate\Contracts\Config\Repository;
use Illuminate\Database\Connection;
use Illuminate\Database\Eloquent\Relations\Relation;
use Illuminate\Database\Migrations\Migrator;
use Illuminate\Foundation\Application;
use Illuminate\Support\Facades\Artisan;
use Illuminate\Support\Facades\DB;
use WorkflowEngine\Definition\DefinitionParser;
use WorkflowEngine\Definition\DefinitionStatus;
use WorkflowEngine\Engine\WorkflowEngine;
use WorkflowEngine\Instance\WorkflowInstance;
use WorkflowEngine\Laravel\Tests\Support\Person;
use WorkflowEngine\Laravel\Tests\Support\RecordingAction;
use WorkflowEngine\Laravel\WrkflwServiceProvider;
use WorkflowEngine\Persistence\DatabaseWorkflowRepository;

/**
 * Eine Laravel-App mit dem Paket. `WF_LARAVEL_DB` wählt sqlite (im Speicher), mariadb oder mysql.
 * Jeder Test beginnt mit einer leeren Datenbank und `php artisan migrate`.
 */
abstract class TestCase extends \Orchestra\Testbench\TestCase
{
    private const string DATABASE = 'wrkflw_laravel_test';

    protected function setUp(): void
    {
        RecordingAction::$calls = [];
        parent::setUp();
        Relation::morphMap(['user' => Person::class], false);
        $this->migrate();
    }

    protected function migrate(): void
    {
        DB::connection()->getSchemaBuilder()->dropAllTables();
        $this->artisanOk('migrate');
    }

    protected function getPackageProviders($app): array
    {
        return [WrkflwServiceProvider::class];
    }

    protected function defineEnvironment($app): void
    {
        $config = $app->make(Repository::class);
        $driver = self::env('WF_LARAVEL_DB');
        $config->set('app.key', 'base64:' . base64_encode(str_repeat('t', 32)));
        $config->set('database.default', 'testing');
        $config->set('database.connections.testing', $driver === 'sqlite' ? self::sqlite() : self::server($driver));
        $config->set('database.connections.andere', self::sqlite());
        $config->set('auth.providers', ['users' => ['driver' => 'eloquent', 'model' => Person::class]]);
        $config->set('mail.default', 'array');
        $config->set('mail.from', ['address' => 'app@example.org', 'name' => 'App']);
        $config->set('queue.default', 'database');
        $config->set('queue.connections.database.connection', null);
        $config->set('queue.failed.database', 'testing');
        // Tabellen `jobs` und `failed_jobs`, wie sie eine frische Laravel-App hat.
        $app->afterResolving('migrator', static function (Migrator $migrator): void {
            $migrator->path(dirname(__DIR__) . '/vendor/orchestra/testbench-core/laravel/migrations');
        });
        $config->set('wrkflw.actions', ['merken' => RecordingAction::class]);
    }

    /** `artisan` ohne Erwartungen; schlägt fehl, wenn das Kommando scheitert. */
    protected function artisanOk(string $command): string
    {
        $exit = Artisan::call($command);
        $output = Artisan::output();
        self::assertSame(0, $exit, $output);

        return $output;
    }

    /**
     * @param array<string, mixed> $steps
     */
    protected function define(string $id, array $steps): void
    {
        $this->repo()->save(DefinitionParser::fromArray([
            'id' => $id,
            'startStep' => array_key_first($steps),
            'steps' => $steps,
        ]), DefinitionStatus::Active);
    }

    protected function engine(): WorkflowEngine
    {
        return $this->service(WorkflowEngine::class);
    }

    protected function repo(): DatabaseWorkflowRepository
    {
        return $this->service(DatabaseWorkflowRepository::class);
    }

    protected function saved(string $id): ?WorkflowInstance
    {
        return $this->repo()->findInstance($id);
    }

    protected function db(): Connection
    {
        return DB::connection();
    }

    /**
     * @template T of object
     *
     * @param class-string<T> $class
     *
     * @return T
     */
    protected function service(string $class): object
    {
        return $this->laravel()->make($class);
    }

    protected function laravel(): Application
    {
        return $this->app ?? throw new \LogicException('Die App läuft nicht.');
    }

    protected static function env(string $name): string
    {
        $value = getenv($name);

        return is_string($value) ? $value : '';
    }

    /**
     * @return array<string, mixed>
     */
    private static function sqlite(): array
    {
        return ['driver' => 'sqlite', 'database' => ':memory:', 'prefix' => '', 'foreign_key_constraints' => true];
    }

    /**
     * @return array<string, mixed>
     */
    private static function server(string $driver): array
    {
        $server = ['host' => self::env('WF_LARAVEL_DB_HOST'), 'port' => self::env('WF_LARAVEL_DB_PORT')];
        $user = self::env('WF_LARAVEL_DB_USER');
        $pass = self::env('WF_LARAVEL_DB_PASS');
        (new \PDO("mysql:host={$server['host']};port={$server['port']}", $user, $pass))
            ->exec('CREATE DATABASE IF NOT EXISTS ' . self::DATABASE . ' CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci');

        return $server + [
            'driver' => $driver,
            'database' => self::DATABASE,
            'username' => $user,
            'password' => $pass,
            'charset' => 'utf8mb4',
            'collation' => 'utf8mb4_unicode_ci',
            'prefix' => '',
            'strict' => true,
        ];
    }
}
