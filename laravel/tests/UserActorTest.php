<?php

declare(strict_types=1);

namespace WorkflowEngine\Laravel\Tests;

use Illuminate\Auth\GenericUser;
use Illuminate\Contracts\Auth\Authenticatable;
use Illuminate\Contracts\Config\Repository;
use Illuminate\Contracts\Routing\Registrar;
use Illuminate\Database\Eloquent\Relations\Relation;
use Illuminate\Support\Facades\Gate;
use Illuminate\Support\Facades\Route;
use PHPUnit\Framework\Attributes\DataProvider;
use WorkflowEngine\Exception\WorkflowException;
use WorkflowEngine\Laravel\Access\ActorResolverInterface;
use WorkflowEngine\Laravel\Access\UserActor;
use WorkflowEngine\Laravel\Http\ApiRoutes;
use WorkflowEngine\Laravel\Tests\Support\Customer;
use WorkflowEngine\Laravel\Tests\Support\Leader;
use WorkflowEngine\Laravel\Tests\Support\Person;
use WorkflowEngine\Rest\Actor;

/** Die Vorgabe für die ID: Eine Person hat genau eine, und eine ID gehört genau einer Person. */
final class UserActorTest extends TestCase
{
    public function testTheIdNamesModelAndKey(): void
    {
        self::assertEquals(new Actor('user:7', 'Alex'), $this->actor(Person::of(7, 'Alex')));
        self::assertEquals(new Actor(Customer::class . ':7', 'Kim'), $this->actor(Customer::of(7, 'Kim')));

        $nameless = (new Person())->forceFill(['id' => 7, 'email' => 'alex@example.org']);
        self::assertEquals(new Actor('user:7', 'user:7'), $this->actor($nameless), 'nie die E-Mail');
    }

    /** Kunde 7 sieht den Durchlauf von Benutzer 7 nicht, auch nicht über eine zweite Anmeldung. */
    public function testTwoUserTablesDoNotShareAWorkflow(): void
    {
        $config = $this->laravel()->make(Repository::class);
        $config->set('auth.providers.users', ['driver' => 'eloquent', 'model' => Person::class]);
        $config->set('auth.providers.customers', ['driver' => 'eloquent', 'model' => Customer::class]);
        $config->set('auth.guards.customer', ['driver' => 'session', 'provider' => 'customers']);
        Route::middleware(['web', 'auth:customer'])->prefix('kunde')->group(static fn (Registrar $router) => ApiRoutes::register($router));
        Gate::define('wrkflw.start', static fn (Authenticatable $user): bool => true);
        $this->define('antrag', ['eingabe' => ['type' => 'interactive', 'transitions' => [['to' => 'ende', 'event' => 'weiter']]], 'ende' => []]);

        $this->actingAs(Person::of(7, 'Alex'));
        $id = $this->postJson('/wrkflw/api/workflows/antrag/instances')->assertCreated()->json('id');
        self::assertIsString($id);
        $this->getJson("/wrkflw/api/instances/{$id}")->assertOk();

        $this->actingAs(Customer::of(7, 'Kim'), 'customer');
        $this->getJson("/kunde/instances/{$id}")->assertNotFound();
        $own = $this->postJson('/kunde/workflows/antrag/instances')->assertCreated()->json('id');
        self::assertIsString($own);
        $this->getJson("/kunde/instances/{$own}")->assertOk();
    }

    /** Vier Augen: Wer einreicht, gibt auch über ein zweites Modell derselben Tabelle nicht frei. */
    public function testASecondModelDoesNotGiveThePersonASecondId(): void
    {
        $config = $this->laravel()->make(Repository::class);
        $config->set('auth.providers.leaders', ['driver' => 'eloquent', 'model' => Leader::class]);
        $config->set('auth.guards.leader', ['driver' => 'session', 'provider' => 'leaders']);
        Route::middleware(['web', 'auth:leader'])->prefix('leitung')->group(static fn (Registrar $router) => ApiRoutes::register($router));

        // Beide werden abgelehnt, sonst bliebe die zweite ID unter der ersten unbemerkt.
        $this->actingAs(Person::of(7, 'Alex'))->getJson('/wrkflw/api/approvals')->assertStatus(500)->assertJsonPath('error.code', 'internal_error');
        $this->actingAs(Leader::of(7), 'leader')->getJson('/leitung/approvals')->assertStatus(500);

        // Derselbe Morph-Name genügt: Dann ist es dieselbe Person.
        Leader::$as = ['morph' => 'user'];
        $this->app?->forgetScopedInstances();
        self::assertSame('user:7', (new UserActor($config))->actor(Person::of(7, 'Alex'))->id);
        self::assertSame('user:7', (new UserActor($config))->actor(Leader::of(7))->id);
    }

    /**
     * @return iterable<string, array{array{morph?: string, table?: string, connection?: string, key?: string}, string|null}>
     */
    public static function secondModels(): iterable
    {
        $two = 'dieselbe Tabelle';
        $same = 'denselben Morph-Namen';
        yield 'gleiche Tabelle' => [[], $two];
        yield 'Tabelle anders geschrieben' => [['table' => 'Users'], $two];
        yield 'Tabelle mit Schema' => [['connection' => 'fremd', 'table' => 'app.users'], $two];
        yield 'zweite Verbindung zur selben Datenbank' => [['connection' => 'zweite'], $two];
        yield 'zweite Verbindung, Präfix ergibt dieselbe Tabelle' => [['connection' => 'praefix', 'table' => 'ers'], $two];
        yield 'dieselbe Datei über einen anderen Pfad' => [['connection' => 'pfad'], $two];
        yield 'Datenbank anders geschrieben' => [['connection' => 'gross'], $two];
        yield 'andere Datenbank' => [['connection' => 'fremd'], null];
        yield 'andere Tabelle' => [['table' => 'leaders'], null];
        yield 'gleicher Name, gleiche Tabelle' => [['morph' => 'user'], null];
        yield 'gleicher Name, anderer Schlüssel' => [['morph' => 'user', 'key' => 'nummer'], $same];
        yield 'gleicher Name, andere Tabelle' => [['morph' => 'user', 'table' => 'leaders'], $same];
        yield 'gleicher Name, andere Datenbank' => [['morph' => 'user', 'connection' => 'fremd'], $same];
        // MariaDB und MySQL vergleichen die IDs ohne Grossschreibung.
        yield 'Name nur in der Schreibweise anders' => [['morph' => 'User', 'table' => 'leaders'], $same];
    }

    /**
     * @param array{morph?: string, table?: string, connection?: string, key?: string} $as
     */
    #[DataProvider('secondModels')]
    public function testASecondModelInTheConfiguration(array $as, ?string $refused): void
    {
        $config = $this->laravel()->make(Repository::class);
        $own = $config->get('database.connections.testing');
        self::assertIsArray($own);
        $config->set('database.connections.zweite', $own);
        $config->set('database.connections.praefix', ['prefix' => 'us'] + $own);
        self::assertIsString($own['database']);
        $config->set('database.connections.pfad', ['database' => './' . $own['database']] + $own);
        $config->set('database.connections.gross', ['database' => strtoupper($own['database'])] + $own);
        $config->set('database.connections.fremd', ['database' => 'andere_datenbank'] + $own);
        $config->set('auth.providers.leaders', ['driver' => 'eloquent', 'model' => Leader::class]);
        Leader::$as = $as;

        // Egal, wer von beiden sich anmeldet.
        foreach ([Person::of(7, 'Alex'), Leader::of(7)] as $user) {
            try {
                $id = (new UserActor($config))->actor($user)->id;
                self::assertNull($refused, "{$id} hätte abgelehnt werden müssen.");
            } catch (WorkflowException $e) {
                self::assertNotNull($refused, $e->getMessage());
                self::assertStringContainsString($refused, $e->getMessage());
            }
        }
    }

    /** Ein Modell, das nicht in config/auth.php steht: abgeleitete Klassen, `Auth::login()`, eigene Provider. */
    public function testAModelOutsideTheConfiguration(): void
    {
        $config = $this->laravel()->make(Repository::class);
        $refused = static function (Authenticatable $user) use ($config): ?string {
            try {
                (new UserActor($config))->actor($user);
            } catch (WorkflowException $e) {
                return $e->getMessage();
            }

            return null;
        };

        self::assertStringContainsString('dieselbe Tabelle', (string) $refused(Leader::of(7)));
        self::assertNull($refused(Customer::of(7, 'Kim')), 'eigene Tabelle, nur ein Provider');

        // Ein geprüftes Modell sagt nichts über das nächste.
        $actor = new UserActor($config);
        $actor->actor(Person::of(7, 'Alex'));
        try {
            $actor->actor(Leader::of(7));
            self::fail('Das zweite Modell blieb ungeprüft.');
        } catch (WorkflowException $e) {
            self::assertStringContainsString('dieselbe Tabelle', $e->getMessage());
        }

        // Was ein eigener Provider liefert, sagt die Konfiguration nicht; es könnte dieselbe Tabelle sein.
        $config->set('auth.providers.sso', ['driver' => 'sso']);
        self::assertStringContainsString('config/auth.php', (string) $refused(Customer::of(7, 'Kim')));
        self::assertNull($refused(Person::of(7, 'Alex')));
        Leader::$as = ['morph' => 'user'];
        self::assertNull($refused(Leader::of(7)), 'dieselbe ID wie das Modell in der Konfiguration');
    }

    /** Die ID ist dauerhaft: Sie nimmt den Schlüssel, nicht, womit sich jemand anmeldet. */
    public function testTheIdUsesTheKeyAndNotTheLoginName(): void
    {
        $user = new class () extends Customer {
            public function getAuthIdentifierName(): string
            {
                return 'email';
            }

            public function getMorphClass(): string
            {
                return 'kunde';
            }
        };

        self::assertSame('kunde:7', $this->actor($user->forceFill(['id' => 7, 'email' => 'kim@example.org', 'name' => 'Kim']))->id);
    }

    /**
     * @return iterable<string, array{Authenticatable, string}>
     */
    public static function unclear(): iterable
    {
        yield 'kein Eloquent-Modell' => [new GenericUser(['id' => 7, 'name' => 'Alex']), 'kein Eloquent-Modell'];
        yield 'andere Tabelle' => [Person::of(7, 'Alex')->setTable('alte_users'), 'mehreren Tabellen'];
        yield 'andere Verbindung' => [Person::of(7, 'Alex')->setConnection('andere'), '$connection'];
        yield 'anderer Schlüssel' => [Person::of(7, 'Alex')->setKeyName('nummer'), 'mehreren Tabellen'];
        yield 'zu lang' => [Customer::of(7, 'Kim')->setIncrementing(false)->forceFill(['id' => '0195a0f1-7c1e-7a52-9d6b-4f7a3d1c2b11']), '64 Zeichen'];
    }

    #[DataProvider('unclear')]
    public function testAnUnclearIdIsRefused(Authenticatable $user, string $why): void
    {
        $this->expectException(WorkflowException::class);
        $this->expectExceptionMessage($why);

        $this->actor($user);
    }

    /** Sonst ergäben `a` mit Schlüssel `1:2` und `a:1` mit Schlüssel `2` dieselbe ID. */
    public function testAMorphNameWithAColonIsRefused(): void
    {
        Leader::$as = ['morph' => 'a:1', 'table' => 'leaders'];
        $this->expectException(WorkflowException::class);
        $this->expectExceptionMessage('Doppelpunkt');

        $this->actor(Leader::of(2));
    }

    public function testTwoModelsWithTheSameMorphNameAreRefused(): void
    {
        $this->laravel()->make(Repository::class)->set('auth.providers', [
            'users' => ['driver' => 'eloquent', 'model' => Person::class],
            'customers' => ['driver' => 'eloquent', 'model' => (new class () extends Customer {
                public function getMorphClass(): string
                {
                    return 'user';
                }
            })::class],
        ]);

        $this->expectException(WorkflowException::class);
        $this->expectExceptionMessage('denselben Morph-Namen');

        $this->actor(Person::of(7, 'Alex'));
    }

    /** Dieselbe Tabelle über die Vorgabe oder über den Namen der Verbindung: dieselbe Person. */
    public function testTheDefaultConnectionByNameIsTheSame(): void
    {
        self::assertSame('user:7', $this->actor(Person::of(7, 'Alex')->setConnection('testing'))->id);
    }

    protected function tearDown(): void
    {
        Leader::$as = [];
        Relation::morphMap([], false);
        parent::tearDown();
    }

    private function actor(Authenticatable $user): Actor
    {
        return $this->service(ActorResolverInterface::class)->actor($user);
    }
}
