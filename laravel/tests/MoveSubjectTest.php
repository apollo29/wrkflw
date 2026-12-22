<?php

declare(strict_types=1);

namespace WorkflowEngine\Laravel\Tests;

use Illuminate\Support\Facades\DB;
use WorkflowEngine\Instance\SubjectMover;

/** `php artisan wrkflw:move-subject` und derselbe Weg im Code (ADR 24). */
final class MoveSubjectTest extends TestCase
{
    protected function setUp(): void
    {
        parent::setUp();
        $this->define('warten', ['eingabe' => ['type' => 'interactive', 'transitions' => [['to' => 'ende', 'event' => 'weiter']]], 'ende' => []]);
    }

    public function testTheCommandReportsTheCount(): void
    {
        $id = $this->engine()->start('warten', [], 'person', 'p-17')->id;
        $untyped = $this->engine()->start('warten', subjectId: 'p-17')->id;

        self::assertStringContainsString('Umgehängt: 1 Durchläufe', $this->artisanOk('wrkflw:move-subject person p-17 firma p-18'));
        self::assertSame(['firma', 'p-18'], [$this->saved($id)?->subjectType, $this->saved($id)?->subjectId]);
        self::assertStringContainsString('Nichts gefunden', $this->artisanOk('wrkflw:move-subject person p-17 firma p-18'));

        self::assertStringContainsString('1 Durchläufe', $this->artisanOk('wrkflw:move-subject "" p-17 person p-18'));
        self::assertSame('person', $this->saved($untyped)?->subjectType);
    }

    public function testItJoinsATransactionOfTheApp(): void
    {
        $id = $this->engine()->start('warten', [], 'person', '7')->id;

        DB::beginTransaction();
        self::assertSame(1, $this->service(SubjectMover::class)->move('person', '7', 'person', '8'));
        DB::rollBack();
        self::assertSame('7', $this->saved($id)?->subjectId);

        DB::transaction(fn () => $this->service(SubjectMover::class)->move('person', '7', 'person', '8'));
        self::assertSame('8', $this->saved($id)->subjectId);
    }
}
