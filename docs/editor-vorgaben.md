# Vorgaben für den Editor

Ab 4.1 kann die Host-App bestimmen, was `<wf-editor>` anbietet (#109, [ADR 28](adr/0028-editor-vorgaben.md)). Alles ist
freiwillig; ohne Einstellung bleibt der Editor, wie er ist.

| Ziel | Host ohne Laravel | Laravel (`config/wrkflw.php`) |
| --- | --- | --- |
| [Aktionen abschalten](#aktionen-abschalten) | `$actions->remove('api_call')` | `'disabled_actions' => ['api_call']` |
| [Einstellung als Auswahl](#einstellung-einer-aktion-als-auswahl) | `configSchema()` mit `select` | gleich |
| [Rollen zur Auswahl](#rollen-zur-auswahl) | `ApiServices(…, roles: new MeineRollen())` | `'roles' => MeineRollen::class` |
| [Nur Entwürfe speichern](#nur-entwürfe-speichern) | `ApiServices(…, draftsOnly: true)` | `'editor' => ['drafts_only' => true]` |
| [Nur ansehen](#nur-ansehen) | Attribut `readonly` und ein Guard | gleich |

## Aktionen abschalten

Eine Aktion ist verfügbar, wenn sie in der `ActionRegistry` steht. Wer die Liste selbst baut, lässt eine eingebaute einfach
weg; `remove()` nimmt sie nachträglich heraus. In Laravel nennt `disabled_actions` die Schlüssel. Einen unbekannten lehnt
die App ab, damit ein Tippfehler nichts eingeschaltet lässt.

| Schlüssel | Karte im Editor |
| --- | --- |
| `send_email` | Auswahl in «Automatisch» |
| `start_workflow` | Workflow |
| `check_data`, `write_data` | Datencheck, Daten schreiben |
| `api_call` | API-Aufruf |
| `otp_request`, `otp_verify` | Bestätigungscode; braucht beide |

- Karte und Schritt-Art verschwinden. Ein vorhandener Schritt bleibt lesbar, mit «Diese Aktion ist nicht verfügbar».
- Die Prüfung lehnt die Aktion beim Speichern als «Aktiv» ab. Dafür braucht der `DefinitionValidator` die
  `KnownActionRule`; in Laravel ist sie dabei.
- **Laufende Durchläufe** und schon aktive Abläufe schlagen an einem solchen Schritt fehl. Vorher suchen:

```sql
SELECT id, version FROM wf_definition WHERE status = 'active' AND active = 1 AND definition LIKE '%"api_call"%';
```

## Einstellung einer Aktion als Auswahl

```php
public function configSchema(): array
{
    return [[
        'name' => 'liste',
        'label' => 'Verteiler',
        'type' => 'select',
        'options' => array_map(
            static fn (Liste $l): array => ['value' => (string) $l->id, 'label' => $l->name],
            $this->listen->alle(),
        ),
    ]];
}
```

Gespeichert wird `value` als Text. Der Editor holt die Liste bei jedem Öffnen. Fehlt ein gespeicherter Wert darin, bleibt er
sichtbar, und der Editor weist darauf hin; das Speichern hält er nicht auf. Die Aktion prüft den Wert selbst, wenn sie läuft.

## Rollen zur Auswahl

```php
use WorkflowEngine\Contracts\{Role, RoleCatalogInterface};

final class MeineRollen implements RoleCatalogInterface
{
    public function roles(): array
    {
        return [new Role('leitung', 'Leitung'), new Role('finanzen', 'Finanzen')];
    }
}
```

Die Rolle einer [Freigabe](freigaben.md) oder einer [Aufgabe](aufgaben.md) ist dann eine Auswahl. Eine gespeicherte Rolle, die nicht in der Liste steht, bleibt
stehen, mit Hinweis. Wer eine Rolle hat, sagt weiterhin `ApproverResolverInterface`; beide müssen dieselben Schlüssel
verwenden. Ein eigener Guard muss `GET /roles` und `GET /capabilities` für alle erlauben, die Abläufe bearbeiten.

## Nur Entwürfe speichern

Für Host-Apps, die selbst veröffentlichen, etwa nach einer Prüfung. Das Feld «Status» fehlt, und der Editor speichert immer
einen Entwurf. Eine aktive Version bleibt daneben in Betrieb. Die API lehnt jeden anderen Status mit 422 ab, auch einen
fehlenden.

Damit lässt sich ein Ablauf auch nicht mehr über Editor und API ausschalten: «Inaktiv» ist ebenfalls gesperrt. Braucht es das, speichert
die Host-App wie unten selbst, mit `DefinitionStatus::Inactive`.

Es genügt die Einstellung am Server; der Editor liest sie mit. Das Attribut `drafts-only` (Einstellung `draftsOnly`) blendet
das Feld nur aus, etwa auf einer einzelnen Seite. Der Server nimmt dann weiterhin alles an.

So veröffentlicht die Host-App den neuesten Entwurf:

```php
$latest = $definitions->versions('antrag')[0];                       // DefinitionRepositoryInterface
$json = $definitions->findJson('antrag', $latest->version);
$definition = DefinitionParser::fromJson($json);
$report = $validator->check($definition);                            // DefinitionValidator
if ($report->isValid()) {
    // null: Inzwischen hat jemand gespeichert; neu lesen und nochmals prüfen.
    $saved = $definitions->saveIf($definition, DefinitionStatus::Active, DefinitionRevision::of($latest->version, $latest->status, $json));
}
```

Es entsteht eine neue, aktive Version. Löschen und «Entwurf verwerfen» sind davon nicht betroffen; dafür gibt es den Guard.

## Nur ansehen

`<wf-editor definition-id="antrag" readonly>` zeigt einen Ablauf ohne Speichern, auch die neueste Version. Als Einstellung
für alle Editoren der Seite heisst es `editorReadOnly`, in Angular in `provideWorkflowAdmin()`.

> **Das ist kein Schutz.** Wer nur ansehen darf, soll auch über die API nichts ändern: Der Guard lehnt `POST` und `DELETE`
> unter `/workflows` ab, ausser `POST /workflows/validate`.
