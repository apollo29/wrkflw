<?php

declare(strict_types=1);

namespace WorkflowEngine\Tests\Integration\Persistence;

use PHPUnit\Framework\Attributes\DataProvider;
use WorkflowEngine\Contracts\ContentCipherInterface;
use WorkflowEngine\Tests\Support\SodiumContentCipher;

/** Löschen über das Subjekt mit Verschlüsselung (ADR 22, 23). */
final class SealedSubjectEraserTest extends SubjectEraserTest
{
    protected function cipher(): ContentCipherInterface
    {
        return new SodiumContentCipher();
    }

    public function testNoStepWritesReadableContent(): void
    {
        $this->submitted('7');
        $this->start('eltern');
        self::assertStringNotContainsString('GEHEIM', $this->dump());
        $this->connection()->listen(static function (\Illuminate\Database\Events\QueryExecuted $query): void {
            self::assertStringNotContainsString('GEHEIM', serialize($query->bindings));
        });
        $this->erase('7');
        self::assertStringNotContainsString('GEHEIM', $this->dump());
    }

    /**
     * @return iterable<string, array{?ContentCipherInterface}>
     */
    public static function wrongKeys(): iterable
    {
        yield 'falscher Schlüssel' => [new SodiumContentCipher('anderer')];
        yield 'ausgeschaltet' => [null];
    }

    #[DataProvider('wrongKeys')]
    public function testUnreadableContentIsErasedToo(?ContentCipherInterface $wrong): void
    {
        $id = $this->submitted('7');
        $parent = $this->start('eltern');
        $this->connection()->table('wf_instance')->where('id', $parent)->update(['subject_id' => '8']);
        $child = $this->reload($parent)->awaitedChildId() ?? '';
        $this->h = $this->harness($wrong);

        $report = $this->erase('7');

        self::assertSame([2, 2, 1], [$report->instances, $report->cancelled, $report->related]);
        self::assertStringNotContainsString('__sealed', json_encode($this->connection()->table('wf_instance')->whereIn('id', [$id, $child])->get(), JSON_THROW_ON_ERROR));
        // Jetzt ist alles ohne den alten Schlüssel lesbar, also nichts Altes mehr da.
        self::assertSame([], $this->reload($id)->publicContext());
        foreach ([...$this->h->workflows->findHistory($id), ...$this->h->audit->entries('approval')] as $entry) {
            self::assertArrayNotHasKey('unreadable', $entry->detail);
        }
        foreach ($this->h->approvals->approvalsOf($id) as $approval) {
            self::assertNull($approval->comment);
        }

        // Der fremde Eltern-Ablauf geht weiter, sobald der Schlüssel wieder stimmt.
        $this->h = $this->harness($this->cipher());
        self::assertSame('GEHEIM-start', $this->reload($parent)->context['iban']);
        $this->h->engine->advance($this->reload($parent));
        self::assertSame('completed', $this->reload($parent)->status->value);
        self::assertSame(1, $this->actions - 1);
    }
}
