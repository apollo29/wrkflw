<?php

declare(strict_types=1);

namespace WorkflowEngine\Tests\Unit\Privacy;

use PHPUnit\Framework\TestCase;
use WorkflowEngine\Contracts\ActorEraserInterface;
use WorkflowEngine\Contracts\AuditLogInterface;
use WorkflowEngine\Contracts\WorkflowRepositoryInterface;
use WorkflowEngine\Exception\ErasureException;
use WorkflowEngine\Instance\InstanceStatus;
use WorkflowEngine\Instance\WorkflowInstance;
use WorkflowEngine\Privacy\ActorEraser;
use WorkflowEngine\Privacy\ActorErasure;
use WorkflowEngine\Privacy\ErasureReport;
use WorkflowEngine\Rest\AuditEntry;
use WorkflowEngine\Tests\Support\InMemoryWorkflowRepository;

final class ActorEraserTest extends TestCase
{
    public function testAStorageWithoutThePortFailsBeforeAnythingChanges(): void
    {
        $audit = self::storage(1);

        try {
            (new ActorEraser(new InMemoryWorkflowRepository(), null, $audit))->forget('user:7');
            self::fail('Ausnahme erwartet.');
        } catch (ErasureException $e) {
            self::assertStringContainsString('InMemoryWorkflowRepository', $e->getMessage());
            self::assertStringNotContainsString('user:7', $e->getMessage());
        }
        self::assertSame(0, $audit->calls);
    }

    public function testAnEmptyIdIsRefused(): void
    {
        $this->expectException(ErasureException::class);

        (new ActorEraser(new InMemoryWorkflowRepository(), null, null))->forget('');
    }

    public function testItRepeatsUntilNothingIsFound(): void
    {
        $audit = self::storage(2);

        self::assertSame(2, (new ActorEraser($this->workflows(), null, $audit))->forget('sam')->audit);
        self::assertSame(3, $audit->calls);
    }

    public function testAPersonStillWorkingIsReported(): void
    {
        $this->expectException(ErasureException::class);
        $this->expectExceptionMessage('Konto sperren');

        (new ActorEraser($this->workflows(), null, self::storage(PHP_INT_MAX)))->forget('sam');
    }

    /** Vor dem Speichern gelten die Personen des gespeicherten Stands. */
    public function testAnInstanceFollowsTheSavedActors(): void
    {
        $instance = self::instance('sam', ['sam', 'lea']);
        $instance->addSubmitters('neu', 'lea');
        $instance->followActors(self::instance(null, ['erased:1', 'lea']));

        self::assertNull($instance->startedBy());
        self::assertSame(['erased:1', 'lea', 'neu'], $instance->submitters());

        $instance->actorsSaved();
        $instance->followActors(self::instance(null, ['erased:1', 'lea', 'erased:2']));
        self::assertSame(['erased:1', 'lea', 'erased:2'], $instance->submitters());
    }

    /** Wer beim eigenen Absenden entfernt wird, kommt nicht zurück, auch nicht beim zweiten Speichern. */
    public function testAStarterErasedWhileSubmittingStaysErased(): void
    {
        $instance = self::instance('sam', []);
        $instance->addSubmitters('sam');
        $saved = self::instance(null, []);
        $instance->followActors($saved);
        $instance->followActors($saved);

        self::assertNull($instance->startedBy());
        self::assertSame([], $instance->submitters());
        self::assertSame([], $instance->context);
    }

    private function workflows(): WorkflowRepositoryInterface&ActorEraserInterface
    {
        $workflows = self::createStubForIntersectionOfInterfaces([WorkflowRepositoryInterface::class, ActorEraserInterface::class]);
        $workflows->method('eraseActor')->willReturn(new ErasureReport());

        return $workflows;
    }

    /**
     * @param list<string> $submitters
     */
    private static function instance(?string $startedBy, array $submitters): WorkflowInstance
    {
        return new WorkflowInstance('1', 'd', 1, 's', InstanceStatus::Running, array_filter(['__startedBy' => $startedBy, '__submittedBy' => $submitters]));
    }

    /**
     * Protokoll, das in den ersten `$finds` Durchgängen etwas findet.
     *
     * @return AuditLogInterface&ActorEraserInterface&object{calls: int}
     */
    private static function storage(int $finds): object
    {
        return new class ($finds) implements AuditLogInterface, ActorEraserInterface {
            public int $calls = 0;

            public function __construct(private readonly int $finds)
            {
            }

            public function record(AuditEntry $entry): void
            {
            }

            public function entries(?string $objectType = null, ?string $objectId = null, int $limit = 100): array
            {
                return [];
            }

            public function eraseActor(ActorErasure $erasure): ErasureReport
            {
                return new ErasureReport(audit: ++$this->calls <= $this->finds ? 1 : 0);
            }
        };
    }
}
