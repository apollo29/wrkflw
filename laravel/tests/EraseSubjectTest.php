<?php

declare(strict_types=1);

namespace WorkflowEngine\Laravel\Tests;

use Illuminate\Support\Facades\DB;
use WorkflowEngine\Contracts\AuditLogInterface;
use WorkflowEngine\Exception\ErasureException;
use WorkflowEngine\Instance\InstanceStatus;
use WorkflowEngine\Privacy\SubjectEraser;

/** `php artisan wrkflw:erase-subject` und derselbe Weg im Code (ADR 23). */
final class EraseSubjectTest extends TestCase
{
    protected function setUp(): void
    {
        parent::setUp();
        $this->define('warten', ['eingabe' => ['type' => 'interactive', 'transitions' => [['to' => 'ende', 'event' => 'weiter']]], 'ende' => []]);
        $this->define('eltern', [
            'kind' => ['action' => 'start_workflow', 'config' => ['workflowId' => 'warten', 'waitForCompletion' => true], 'transitions' => [['to' => 'ende']]],
            'ende' => [],
        ]);
    }

    public function testTheCommandReportsCountsOnly(): void
    {
        $id = $this->start('warten', 'p-17');

        $output = $this->artisanOk('wrkflw:erase-subject person p-17 --reason=Löschbegehren');

        self::assertStringContainsString('1 Durchläufe, davon 1 abgebrochen', $output);
        self::assertStringNotContainsString('p-17', $output);
        $instance = $this->saved($id);
        self::assertSame([InstanceStatus::Cancelled, []], [$instance?->status, $instance?->publicContext()]);
        self::assertStringContainsString('Löschbegehren', $this->table('wf_history'));
        self::assertStringContainsString('Nichts gefunden', $this->artisanOk('wrkflw:erase-subject person p-17'));
    }

    public function testAnEmptyTypeMeansWithoutType(): void
    {
        $typed = $this->start('warten', '7');
        $id = $this->engine()->start('warten', ['iban' => 'GEHEIM'], subjectId: '7')->id;

        self::assertStringContainsString('1 Durchläufe', $this->artisanOk('wrkflw:erase-subject "" 7'));
        self::assertTrue($this->saved($id)?->isErased());
        self::assertFalse($this->saved($typed)?->isErased());
    }

    public function testRelativesOfAnotherSubjectAreNamed(): void
    {
        $parent = $this->start('eltern', 'p-17');
        DB::table('wf_instance')->where('id', $parent)->update(['subject_id' => 'p-18']);

        self::assertSame($parent, trim($this->artisanOk('wrkflw:erase-subject person p-17 --related')));
        self::assertStringContainsString('1 verwandte Durchläufe', $this->artisanOk('wrkflw:erase-subject person p-17'));
        self::assertSame($parent, trim($this->artisanOk('wrkflw:erase-subject person p-17 --related')));
    }

    public function testItJoinsATransactionOfTheApp(): void
    {
        $id = $this->start('warten', '7');

        DB::beginTransaction();
        self::assertSame(1, $this->service(SubjectEraser::class)->erase('person', '7', 'gelöscht')->cancelled);
        DB::rollBack();
        self::assertSame('GEHEIM', $this->saved($id)?->context['iban'] ?? null);

        DB::transaction(fn () => $this->service(SubjectEraser::class)->erase('person', '7', 'gelöscht'));
        self::assertStringNotContainsString('GEHEIM', $this->table('wf_instance'));
    }

    public function testAnOwnStorageWithoutThePortFails(): void
    {
        $id = $this->start('warten', '7');
        $this->laravel()->scoped(AuditLogInterface::class, static fn (): AuditLogInterface => self::createStub(AuditLogInterface::class));

        try {
            $this->service(SubjectEraser::class)->erase('person', '7', 'gelöscht');
            self::fail('Ausnahme erwartet.');
        } catch (ErasureException $e) {
            self::assertStringContainsString('nichts geändert', $e->getMessage());
        }
        self::assertSame('GEHEIM', $this->saved($id)?->context['iban'] ?? null);
    }

    private function start(string $definition, string $subject): string
    {
        return $this->engine()->start($definition, ['iban' => 'GEHEIM'], 'person', $subject)->id;
    }

    private function table(string $name): string
    {
        return json_encode(DB::table($name)->get(), JSON_THROW_ON_ERROR | JSON_UNESCAPED_UNICODE);
    }
}
