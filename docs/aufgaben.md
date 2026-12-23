# Aufgaben

Ein Schritt der Art `tasks` öffnet mehrere Aufgaben zugleich, je für eine Rolle und mit eigener Frist. Sind alle erledigt,
geht der Durchlauf von selbst weiter. Seit 4.1. Hintergründe und Entscheide: [ADR 26](adr/0026-aufgaben.md).

## Beispiel «Eintritt vorbereiten»

```json
{
  "id": "eintritt",
  "name": "Eintritt",
  "startStep": "vorbereiten",
  "steps": {
    "vorbereiten": {
      "type": "tasks",
      "ui": { "title": "Eintritt vorbereiten" },
      "tasks": [
        { "key": "konto", "title": "Konto anlegen", "role": "it", "dueDays": 3 },
        { "key": "schluessel", "title": "Schlüssel bereitlegen", "role": "empfang", "dueDays": 5 },
        { "key": "vertrag", "title": "Vertrag ablegen", "role": "personal" }
      ],
      "transitions": [{ "to": "mail" }]
    },
    "mail": {
      "action": "send_email",
      "config": { "to": "team@example.org", "subject": "Alles bereit", "body": "Der Eintritt ist vorbereitet." },
      "transitions": []
    }
  }
}
```

| Angabe an der Aufgabe | Bedeutung |
| --- | --- |
| `key` | Pflicht, eindeutig je Schritt, höchstens 64 Zeichen; steht im Verlauf |
| `title` | Pflicht, höchstens 255 Zeichen, fester Text ohne Platzhalter; er bleibt lesbar in der Datenbank |
| `role` | Pflicht, höchstens 64 Zeichen: Wer diese Rolle hat, erledigt die Aufgabe |
| `dueDays` | Frist in Tagen ab dem Erreichen des Schritts (0 bis 365); sortiert die Liste, erzwingt nichts |

Ein Schritt hat 1 bis 50 Aufgaben, keine Aktion, und seine Übergänge haben kein `event`; Bedingungen gehen. Fehler meldet
die Prüfung mit `tasks_invalid`. Ein Formular davor braucht es nicht. Im Editor
(`<wf-editor>`) legt die Karte «Aufgaben» einen solchen Schritt an, sobald die Host-App Aufgaben eingerichtet hat
(`tasks` in `GET /capabilities`). Der Schlüssel entsteht dort aus dem ersten Titel und bleibt danach gleich, damit der Verlauf
zuordenbar bleibt. Die Schritt-Art ist fest, damit ein Wechsel die Aufgaben nicht verliert.

## Einrichten

**Laravel:** `php artisan migrate`, fertig. Die Rollen kommen aus derselben Klasse wie bei Freigaben (`approvers` in
`config/wrkflw.php`, [Rollen und Personen](freigaben.md#rollen-und-personen)).

**Sonst** die Migration `4.1.0-003-task` ausführen und das Bündel mitgeben:

```php
use WorkflowEngine\Persistence\DatabaseTaskRepository;
use WorkflowEngine\Task\TaskGate;

$tasks = new DatabaseTaskRepository($db, $clock);   // dieselbe Verbindung $db, dasselbe Präfix, derselbe Verschlüsseler
$engine = new WorkflowEngine(
    /* … wie bisher … */
    tasks: new TaskGate(
        $tasks,
        new MyApprovers(),                          // ApproverResolverInterface, derselbe wie für Freigaben
        new DatabaseDataSourceStore($db, $clock),   // Protokoll, optional
        new TaskMails(),                            // TaskListenerInterface, optional
        new Verwaltung(),                           // TaskSupervisorInterface, optional
    ),
);

// Beide müssen die Ablage kennen, sonst bleiben Personen und Kommentare dort stehen:
$actorEraser = new ActorEraser($workflowRepository, $approvalRepository, $auditLog, $tasks);
$subjectEraser = new SubjectEraser($workflowRepository, $approvalRepository, $auditLog, $tasks);
```

Ohne `tasks` schlägt ein Durchlauf an einem solchen Schritt mit klarer Meldung fehl; alles andere läuft wie bisher.

## Erledigen

```php
$engine->completeTask($taskId, $actor, 'Liegt am Empfang');   // Kommentar freiwillig
```

| Ausnahme | API | Grund |
| --- | --- | --- |
| `TaskDeniedException` | 403 `task_denied` (nur Admins) | Rolle fehlt |
| `InvalidStateException` | 409 `invalid_state` | schon von jemand anderem erledigt, oder der Durchlauf ist abgebrochen |
| `InputRejectedException` | 422 `input_rejected` | Kommentar über 2000 Zeichen |
| `NotFoundException` | 404 | unbekannte Aufgabe; über die API auch bei fehlender Rolle |

- Ein Doppelklick derselben Person liefert den aktuellen Stand ohne Fehler.
- Schliessen zwei Personen die letzten beiden Aufgaben zugleich ab, geht der Durchlauf genau einmal weiter.
- Es gibt **kein Vier-Augen-Prinzip**: Wer das Formular eingereicht hat, darf Aufgaben erledigen. Wo ein Entscheid nötig ist,
  gehört eine [Freigabe](freigaben.md) hin.
- **Rückgängig** machen lässt sich eine erledigte Aufgabe nicht.
- Scheitert nach der letzten Aufgabe die Bedingung eines Übergangs, etwa an einer Division durch 0, scheitert der Aufruf: Die
  Aufgabe bleibt offen, und der Durchlauf wartet, bis sich die Bedingung auswerten lässt. Freigaben verhalten sich gleich.
- Kommt der Durchlauf ein zweites Mal an den Schritt, etwa über eine Schleife, beginnt eine neue Runde: Alle Aufgaben sind
  wieder offen, die alten bleiben mit ihrer Runde gespeichert.

**Ohne die Rolle erledigen**, etwa als Verwaltung: Dafür gibt die Host-App ein `TaskSupervisorInterface` an. Vorgegeben ist
niemand. Für Freigaben gilt die Ausnahme nie.

```php
final class Verwaltung implements TaskSupervisorInterface
{
    public function mayComplete(Task $task, Actor $actor): bool
    {
        return in_array($actor->id, ['user:1', 'user:2'], true);
    }
}
```

In Laravel als Bindung: `$this->app->scoped(TaskSupervisorInterface::class, Verwaltung::class);`. In «Meine Aufgaben» stehen
weiterhin nur Aufgaben der eigenen Rollen; die übrigen nennt `GET /instances/{id}/tasks` mit `canComplete`.

## REST-API

| Route | Inhalt |
| --- | --- |
| `GET /tasks` | offene Aufgaben der eigenen Rollen, älteste Frist zuerst, je mit Stand (`done`, `total`); `limit`, `offset` |
| `GET /instances/{id}/tasks` | alle Aufgaben eines Durchlaufs, für Admins, Zuständige und Einreichende; sonst 404 |
| `POST /tasks/{id}/complete` | `{ "comment": "…" }`, optional |

**Einreichende** sind, wer im Durchlauf ein Formular abgeschickt hat. Wer ihn nur gestartet hat, etwa weil er mit den Aufgaben
beginnt, sieht den Stand in `current-step` («0 von 2»), die Liste aber nicht. Braucht er sie, zeigt die Host-App sie über den
PHP-Port.

`GET /capabilities` meldet `tasks`; `current-step` und die Liste der Durchläufe nennen den Stand, solange einer auf Aufgaben
wartet. Vertrag: [`openapi.yaml`](openapi.yaml), für Oberflächen [`schritt-ui.md`](schritt-ui.md#aufgaben).

**Wer erledigt hat und den Kommentar** zeigt die API nur Admins. Die Host-App bekommt beides über
`TaskRepositoryInterface::tasksOf($instanceId)` und entscheidet selbst, wem sie es zeigt.

**Oberfläche:** Der Runner nennt den Grund des Wartens, die Übersicht «1 von 3 Aufgaben erledigt», der Verlauf jede erledigte
Aufgabe. «Meine Aufgaben» baut die Host-App selbst; im Angular-Client gibt es dafür `WorkflowApi.tasks`.

## Benachrichtigen

`TaskListenerInterface` bekommt `opened()` einmal je Schritt mit allen Aufgaben und `completed()` je erledigter Aufgabe,
nachdem der Stand gespeichert ist. Dort nur einen Job einreihen: Ein Fehler hält den Ablauf nicht auf, und ein durch einen
Absturz verlorener Aufruf kommt nicht wieder. In Laravel genügt eine Bindung.

## Abbrechen, fortsetzen, löschen, umhängen

| Was | Aufgaben |
| --- | --- |
| Durchlauf abbrechen | offene werden geschlossen (`skipped`), erledigte bleiben |
| [Fortsetzen](betrieb.md#fehlgeschlagene-durchläufe-fortsetzen) | Scheitert ein Schritt danach, bleiben sie erledigt. Scheiterte der Aufgaben-Schritt selbst, öffnet er sie neu |
| [Verschlüsseln](betrieb.md#inhalte-verschlüsseln) | Der Kommentar ist verschlüsselt; Titel, Rolle, Frist und Person sind lesbar |
| [Subjekt löschen](betrieb.md#alle-inhalte-eines-subjekts-löschen) | offene werden geschlossen, Kommentare geleert |
| [Person löschen](laravel.md#personen-löschen) | Pseudonym statt Person; Kommentare auf Wunsch geleert |
| [Umhängen](betrieb.md#durchläufe-auf-ein-anderes-subjekt-umhängen) | Aufgaben bleiben offen und zeigen das neue Subjekt |

## Einführen und zurück

Definitionen mit Aufgaben **erst veröffentlichen, wenn alle Prozesse auf 4.1 sind** (Web, Scheduler, Queue). 4.0 kann sie nicht
lesen: Starten und Weiterführen scheitern mit «unbekannter Typ». Wer auf 4.0 zurück muss, beendet diese Durchläufe vorher oder
bricht sie ab; das geht auch noch mit 4.0. Danach den Ablauf ersetzen. Die übrigen Abläufe sind nicht betroffen, die Tabelle
`wf_task` stört 4.0 nicht.
