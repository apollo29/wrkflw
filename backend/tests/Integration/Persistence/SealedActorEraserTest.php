<?php

declare(strict_types=1);

namespace WorkflowEngine\Tests\Integration\Persistence;

use WorkflowEngine\Contracts\ContentCipherInterface;
use WorkflowEngine\Tests\Support\SodiumContentCipher;

/** Eine Person entfernen, während die Ablage verschlüsselt (ADR 22): dieselben Tests, auch mit Prozessen. */
final class SealedActorEraserTest extends ActorEraserTest
{
    protected function setUp(): void
    {
        putenv('WF_TEST_SEALED=1');
        parent::setUp();
    }

    protected function tearDown(): void
    {
        parent::tearDown();
        putenv('WF_TEST_SEALED');
    }

    protected function cipher(): ContentCipherInterface
    {
        return new SodiumContentCipher();
    }
}
