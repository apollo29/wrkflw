<?php

declare(strict_types=1);

namespace WorkflowEngine\Tests\Integration\Persistence;

use WorkflowEngine\Definition\DefinitionParser;
use WorkflowEngine\Definition\DefinitionStatus;
use WorkflowEngine\Exception\NotFoundException;
use WorkflowEngine\Instance\InstanceStatus;
use WorkflowEngine\Tests\Support\DatabaseApprovalEngine;
use WorkflowEngine\Tests\Support\IntegrationTestCase;

/** Start in zwei Teilen (#46) in einer Transaktion der Host-App. */
final class PrepareStartTest extends IntegrationTestCase
{
    private DatabaseApprovalEngine $h;

    protected function setUp(): void
    {
        parent::setUp();
        $this->h = new DatabaseApprovalEngine($this->connection());
        $this->h->workflows->save(DefinitionParser::fromArray([
            'id' => 'mail',
            'startStep' => 'senden',
            'steps' => [
                'senden' => ['type' => 'automatic', 'action' => 'send_email', 'transitions' => [['to' => 'ende']]],
                'ende' => ['type' => 'automatic'],
            ],
        ]), DefinitionStatus::Active);
    }

    public function testCommitThenContinue(): void
    {
        $id = $this->connection()->transaction(fn (): string => $this->h->engine->prepareStart('mail')->id);

        self::assertSame(InstanceStatus::Running, $this->h->workflows->findInstance($id)?->status);
        self::assertSame(InstanceStatus::Completed, $this->h->engine->continueStart($id)->status);
        self::assertSame(InstanceStatus::Completed, $this->h->workflows->findInstance($id)?->status);
    }

    public function testARolledBackStartNeverComesBack(): void
    {
        $db = $this->connection();
        $db->beginTransaction();
        $instance = $this->h->engine->prepareStart('mail');
        $db->rollBack();

        foreach ([fn () => $this->h->engine->continueStart($instance->id), fn () => $this->h->engine->advance($instance)] as $call) {
            try {
                $call();
                self::fail('Der Durchlauf besteht nicht mehr.');
            } catch (NotFoundException) {
                self::assertNull($this->h->workflows->findInstance($instance->id));
            }
        }
    }
}
