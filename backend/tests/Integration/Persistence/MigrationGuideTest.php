<?php

declare(strict_types=1);

namespace WorkflowEngine\Tests\Integration\Persistence;

use PHPUnit\Framework\Attributes\CoversNothing;
use WorkflowEngine\Tests\Support\IntegrationTestCase;

/** Führt die Abfrage aus `docs/migration-v4.md` so aus, wie sie dort steht. */
#[CoversNothing]
final class MigrationGuideTest extends IntegrationTestCase
{
    public function testTheQueryFindsTemplatesAndWorkflowsWithForbiddenAddresses(): void
    {
        $this->requireMySqlFamily('die Abfrage nutzt deren REGEXP.');
        $guide = (string) file_get_contents(dirname(__DIR__, 4) . '/docs/migration-v4.md');
        self::assertSame(1, preg_match('/Abfrage für MariaDB und MySQL.*?```sql\\n(.*?);\\n```/s', $guide, $m));

        $bodies = [
            'gut-link' => '<a href="https://a.example:80/x">x</a><a href=\'mailto:x@example.org\'>x</a><a href="/a:b">x</a>',
            'gut-platzhalter' => '<a href="{{link}}">x</a>',
            'gut-bild' => '<img src="data:image/png;base64,AA"><img src="cid:logo">',
            'schlecht-gross' => '<a HREF = "JavaScript:x()">x</a>',
            'schlecht-offen' => '<a href=msteams:/l/x>x</a>',
            'schlecht-port' => "<a href='example.org:8080/x'>x</a>",
        ];
        $db = $this->connection();
        foreach ($bodies as $id => $body) {
            $db->table('wf_template')->insert(['id' => $id, 'name' => $id, 'body' => $body]);
            $db->table('wf_definition')->insert([
                'id' => $id,
                'version' => 2,
                'name' => $id,
                'definition' => json_encode(['steps' => ['mail' => ['config' => ['body' => $body]]]], \JSON_THROW_ON_ERROR),
            ]);
        }

        $found = [];
        foreach ($db->select($m[1]) as $row) {
            $found[] = implode(' ', array_filter((array) $row, is_scalar(...)));
        }
        sort($found);

        self::assertSame([
            'Ablauf schlecht-gross 2',
            'Ablauf schlecht-offen 2',
            'Ablauf schlecht-port 2',
            'Vorlage schlecht-gross',
            'Vorlage schlecht-offen',
            'Vorlage schlecht-port',
        ], $found);
    }
}
