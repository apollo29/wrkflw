<?php

declare(strict_types=1);

namespace WorkflowEngine\Tests\Support;

/** Beispiel-Ablauf mit Aufgaben (#107). */
final class TaskDefinitions
{
    /**
     * @param array<string, mixed>       $after Schritte nach den Aufgaben; ohne Angabe eine Mail
     * @param array<string, mixed>       $step  weitere Angaben am Schritt
     *
     * @return array<string, mixed>
     */
    public static function eintritt(array $after = [], array $step = []): array
    {
        $after = $after === [] ? ['mail' => ['action' => 'send_email', 'config' => ['to' => 'hr@example.org', 'subject' => 'Bereit', 'body' => 'Alles erledigt.'], 'transitions' => [['to' => 'ende']]]] : $after;

        return ['id' => 'eintritt', 'name' => 'Eintritt', 'startStep' => 'vorbereiten', 'steps' => [
            'vorbereiten' => $step + [
                'type' => 'tasks',
                'ui' => ['title' => 'Eintritt vorbereiten'],
                'tasks' => [
                    ['key' => 'konto', 'title' => 'Konto anlegen', 'role' => 'it', 'dueDays' => 3],
                    ['key' => 'schluessel', 'title' => 'Schlüssel ausgeben', 'role' => 'empfang'],
                    ['key' => 'laptop', 'title' => 'Laptop bestellen', 'role' => 'it', 'dueDays' => 1],
                ],
                'transitions' => [['to' => (string) array_key_first($after)]],
            ],
        ] + $after + ['ende' => []]];
    }
}
