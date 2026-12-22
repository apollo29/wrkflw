<?php

declare(strict_types=1);

namespace WorkflowEngine\Laravel\Tests;

use WorkflowEngine\Laravel\Tests\Support\Person;
use WorkflowEngine\Rest\Actor;

/** Führt Beispiele aus `docs/laravel.md` aus, wie sie dort stehen. */
final class DocsTest extends TestCase
{
    /** Ein internes Formular sieht nur die Buchhaltung, nicht wer den Ablauf gestartet hat. */
    public function testTheRuleThatHidesAnInternalForm(): void
    {
        $this->example('Beispiel: internes Formular');
        $form = static fn (string $to, string $field): array => [
            'type' => 'interactive',
            'ui' => ['fields' => [['name' => $field, 'label' => $field]]],
            'transitions' => [['to' => $to, 'event' => 'weiter']],
        ];
        $this->define('spesen', ['eingabe' => $form('verbuchen', 'betrag'), 'verbuchen' => $form('ende', 'konto'), 'ende' => []]);
        $alex = Person::of(7, 'Alex');
        $kim = Person::of(8, 'Kim')->forceFill(['is_accountant' => true]);
        $path = '/wrkflw/api/instances/' . $this->engine()->start('spesen', startedBy: new Actor('user:7', 'Alex'))->id;
        $weiter = ['event' => 'weiter', 'payload' => ['konto' => '4000']];

        $this->actingAs($kim)->getJson($path . '/current-step')->assertNotFound();
        $this->actingAs($alex)->postJson($path . '/events', ['event' => 'weiter'])->assertOk()->assertJsonPath('currentStep', 'verbuchen');

        foreach (['', '/current-step'] as $read) {
            $this->actingAs($alex)->getJson($path . $read)->assertNotFound();
        }
        $this->actingAs($alex)->postJson($path . '/events', $weiter)->assertNotFound();
        $this->actingAs($kim)->getJson($path . '/current-step')->assertOk()->assertJsonPath('step', 'verbuchen');
        $this->actingAs($kim)->postJson($path . '/events', $weiter)->assertOk()->assertJsonPath('status', 'completed');
        // Direkt danach zeigt der Runner den neuen Stand; absenden darf Kim dort nichts mehr.
        $this->actingAs($kim)->getJson($path . '/current-step')->assertOk()->assertJsonPath('finished', true);
        $this->actingAs($kim)->postJson($path . '/events', $weiter)->assertForbidden();
        $this->actingAs($alex)->getJson($path . '/current-step')->assertOk()->assertJsonPath('finished', true);
    }

    private function example(string $comment): void
    {
        $doc = (string) file_get_contents(dirname(__DIR__, 2) . '/docs/laravel.md');
        self::assertSame(1, preg_match('/<!-- ' . preg_quote($comment, '/') . '.*?-->\n```php\n(.*?)```/s', $doc, $m), $comment);
        $file = (string) tempnam(sys_get_temp_dir(), 'wrkflw');
        file_put_contents($file, <<<PHP
            <?php
            use Illuminate\Support\Facades\Gate;
            use WorkflowEngine\Instance\WorkflowInstance;
            use WorkflowEngine\Laravel\Access\ActorResolverInterface;
            use WorkflowEngine\Laravel\Tests\Support\Person as User;

            {$m[1]}
            PHP);
        try {
            require $file;
        } finally {
            unlink($file);
        }
    }
}
