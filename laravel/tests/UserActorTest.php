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
use WorkflowEngine\Laravel\Http\ApiRoutes;
use WorkflowEngine\Laravel\Tests\Support\Customer;
use WorkflowEngine\Laravel\Tests\Support\Person;
use WorkflowEngine\Rest\Actor;

/** Die Vorgabe für die ID: Zwei Personen bekommen nie dieselbe. */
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

    /**
     * @return iterable<string, array{Authenticatable, string}>
     */
    public static function unclear(): iterable
    {
        yield 'kein Eloquent-Modell' => [new GenericUser(['id' => 7, 'name' => 'Alex']), 'kein Eloquent-Modell'];
        yield 'andere Tabelle' => [Person::of(7, 'Alex')->setTable('alte_users'), 'mehreren Tabellen'];
        yield 'andere Verbindung' => [Person::of(7, 'Alex')->setConnection('andere'), 'mehreren Tabellen'];
        yield 'zu lang' => [Customer::of(7, 'Kim')->setIncrementing(false)->forceFill(['id' => '0195a0f1-7c1e-7a52-9d6b-4f7a3d1c2b11']), '64 Zeichen'];
    }

    #[DataProvider('unclear')]
    public function testAnUnclearIdIsRefused(Authenticatable $user, string $why): void
    {
        $this->expectException(WorkflowException::class);
        $this->expectExceptionMessage($why);

        $this->actor($user);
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
        Relation::morphMap([], false);
        parent::tearDown();
    }

    private function actor(Authenticatable $user): Actor
    {
        return $this->service(ActorResolverInterface::class)->actor($user);
    }
}
