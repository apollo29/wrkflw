<?php

declare(strict_types=1);

namespace Database\Seeders;

use App\Models\User;
use Illuminate\Database\Seeder;
use WorkflowEngine\Contracts\WorkflowRepositoryInterface;
use WorkflowEngine\Definition\DefinitionParser;
use WorkflowEngine\Definition\DefinitionStatus;

class DatabaseSeeder extends Seeder
{
    public function run(WorkflowRepositoryInterface $workflows): void
    {
        User::factory()->create(['name' => 'Alex', 'email' => 'alex@example.org']);
        User::factory()->create(['name' => 'Kim, Buchhaltung', 'email' => 'kim@example.org']);

        $workflows->save(DefinitionParser::fromArray([
            'id' => 'spesen',
            'name' => 'Spesen',
            'startStep' => 'eingabe',
            'steps' => [
                'eingabe' => [
                    'type' => 'interactive',
                    'ui' => ['title' => 'Spesen erfassen', 'fields' => [
                        ['name' => 'zweck', 'label' => 'Zweck', 'required' => true],
                        ['name' => 'betrag', 'label' => 'Betrag', 'type' => 'number', 'required' => true],
                    ]],
                    'transitions' => [['to' => 'verbuchen', 'event' => 'einreichen', 'label' => 'Einreichen']],
                ],
                'verbuchen' => [
                    'type' => 'interactive',
                    'ui' => ['title' => 'Spesen verbuchen', 'fields' => [
                        ['name' => 'zweck', 'label' => 'Zweck', 'type' => 'display'],
                        ['name' => 'konto', 'label' => 'Konto', 'required' => true],
                    ]],
                    'transitions' => [['to' => 'warten', 'event' => 'verbuchen', 'label' => 'Verbuchen']],
                ],
                'warten' => ['type' => 'timer', 'delaySeconds' => 1, 'transitions' => [['to' => 'mail']]],
                'mail' => [
                    'action' => 'send_email',
                    'config' => ['to' => '{{mail}}', 'subject' => 'Spesen: {{zweck}}', 'body' => '<p>Betrag: {{betrag}}</p>'],
                    'transitions' => [['to' => 'ende']],
                ],
                'ende' => [],
            ],
        ]), DefinitionStatus::Active);
    }
}
