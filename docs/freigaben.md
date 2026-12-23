# Freigaben

Ein Durchlauf wartet, bis eine Person mit der verlangten Rolle freigibt oder ablehnt.
Hintergründe und Entscheide: [ADR 18](adr/0018-freigaben.md). Arbeit, die mehrere Rollen gleichzeitig erledigen,
ist ein Schritt mit [Aufgaben](aufgaben.md).

## Beispiel «Formular mit Freigabe»

```json
{
  "id": "spesen",
  "name": "Spesen",
  "startStep": "formular",
  "steps": {
    "formular": {
      "type": "interactive",
      "ui": {
        "title": "Spesen erfassen",
        "fields": [
          { "name": "betrag", "label": "Betrag", "type": "number", "required": true },
          { "name": "iban", "label": "IBAN", "type": "text", "sensitive": true }
        ]
      },
      "transitions": [{ "to": "freigabe_1", "event": "einreichen", "label": "Einreichen" }]
    },
    "freigabe_1": {
      "type": "approval",
      "role": "leitung",
      "dueDays": 7,
      "ui": { "title": "Freigabe Leitung" },
      "transitions": [{ "to": "freigabe_2" }]
    },
    "freigabe_2": {
      "type": "approval",
      "role": "finanzen",
      "ui": { "title": "Freigabe Finanzen" },
      "transitions": [{ "to": "mail" }]
    },
    "mail": {
      "action": "send_email",
      "config": { "to": "buchhaltung@example.org", "subject": "Spesen freigegeben", "body": "Betrag: {{ betrag }}" },
      "transitions": [{ "to": "ende" }]
    },
    "ende": {}
  }
}
```

Dasselbe Muster aus PHP, etwa für ein Formular «Stufen und Rollen» in der Host-App:

```php
use WorkflowEngine\Definition\FormWithApproval;

$definition = FormWithApproval::definition(
    id: 'spesen',
    name: 'Spesen',
    fields: [['name' => 'betrag', 'label' => 'Betrag', 'type' => 'number', 'required' => true]],
    roles: ['leitung', 'finanzen'],
    afterApproval: ['mail' => ['action' => 'send_email', 'config' => [/* … */]]],
    dueDays: 7,
);
```

| Angabe am Schritt | Bedeutung |
| --- | --- |
| `role` | Pflicht, höchstens 64 Zeichen: wer diese Rolle hat, entscheidet |
| `dueDays` | Frist in Tagen ab der Anfrage (0 bis 365); sortiert die Liste, erzwingt nichts |
| `ui.title` | Titel in der Liste; sonst der Name des Schritts |

## Eigener Weg nach einer Ablehnung

Ohne weitere Angabe endet der Durchlauf mit der Ablehnung. Seit 4.1 kann jede Freigabe einen eigenen Weg dafür haben, etwa für
eine Absage ([ADR 29](adr/0029-weg-nach-ablehnung.md)): ein Übergang mit dem Ereignis `reject`.

```json
"freigabe_1": {
  "type": "approval",
  "role": "leitung",
  "transitions": [{ "to": "freigabe_2" }, { "to": "absage", "event": "reject" }]
},
"absage": {
  "action": "send_email",
  "config": { "to": "{{ email }}", "subject": "Dein Antrag", "body": "Leider nein. {{ rejection.comment }}" },
  "transitions": [{ "to": "ende" }]
}
```

- **Am Ende steht «abgelehnt».** Der Durchlauf ist unterwegs offen und endet dann mit `rejected` statt `completed`, auch für den
  übergeordneten Ablauf und in Listen. Scheitert ein Schritt oder bricht ihn jemand ab, gilt `failed` oder `cancelled`.
- **Der Grund** steht den Schritten in `rejection` zur Verfügung: `step`, `title`, `role`, `level`, `comment` und `at`, ohne die Person.
  Die REST-API gibt ihn nicht aus. Eine Mail tut es, sobald der Platzhalter darin steht.
- **Bedingungen** gehen auch hier, etwa `"when": "context['rejection']['level'] == 1"`. Trifft keine zu, endet der Durchlauf sofort.
  Lässt sich eine nicht auswerten, etwa wegen einer Division durch 0, scheitert das Ablehnen, und die Freigabe bleibt offen.
- **Danach folgt keine Freigabe mehr,** auch nicht über ein Formular davor. Nachbessern und neu einreichen gibt es in 4.1 nicht.
  Formulare, Wartezeiten, [Aufgaben](aufgaben.md) und Unter-Abläufe gehen.
- **Hat die Freigabe nur diesen Weg,** schliesst das Freigeben den Durchlauf ab.
- Ein Formularfeld namens `rejection` lehnt die Prüfung in solchen Abläufen ab.
- Im Editor heisst die Angabe an der Freigabe «Nach einer Ablehnung»: Vorgabe ist «Der Ablauf endet», sonst ein Schritt, auf Wunsch
  mit Bedingung. Die Vorschau zeigt den Weg als «Abgelehnt». Wer eine Freigabe löscht, führt damit nie alle in die Absage: Der
  Editor lässt den Weg davor offen und nennt den Schritt.

Aus PHP: `FormWithApproval::definition(…, afterRejection: ['absage' => ['action' => 'send_email', 'config' => [/* … */]]])`.

**Erst veröffentlichen, wenn alle Prozesse auf 4.1 sind.** 4.0 übergeht den Weg: Eine Ablehnung beendet den Durchlauf sofort. Ist
einer schon auf dem Weg, führt ihn 4.0 weiter und schliesst ihn als `completed` ab. Speichern lässt sich ein solcher Ablauf mit 4.0
nicht, und eine Freigabe, die nur diesen Weg hat, scheitert dort beim Freigeben.

## Regeln

Regeln, die der `DefinitionValidator` prüft: Vor der ersten Freigabe steht auf jedem Weg ein
Formularschritt. Eine zweite Stufe folgt direkt auf die erste und hat eine andere Rolle.
Erlaubt sind zwei Stufen; `new DefinitionValidator($expressions, $rules, maxApprovalLevels: 3)`
ändert das, `0` schaltet Freigaben aus.

## Einrichten

```php
use WorkflowEngine\Approval\ApprovalGate;
use WorkflowEngine\Persistence\DatabaseApprovalRepository;
use WorkflowEngine\Persistence\DatabaseDataSourceStore;

$engine = new WorkflowEngine(
    new DatabaseWorkflowRepository($db, $clock),
    $actions,
    $expressions,
    $clock,
    approvals: new ApprovalGate(
        new DatabaseApprovalRepository($db, $clock),  // dieselbe Verbindung $db!
        new LaravelApprovers(),
        new DatabaseDataSourceStore($db, $clock),     // Protokoll, optional
        new ApprovalMails(),                          // Benachrichtigung, optional
    ),
);
```

Die Tabelle `wf_approval` legt die Migration `4.0.0-001-approval` an. Alle Ablagen müssen
dieselbe `Connection` (und dasselbe Tabellen-Präfix) verwenden, sonst ist ein Entscheid nicht in einer Transaktion.

Mit `DatabaseDataSourceStore` stehen Entscheide samt Kommentar in `wf_audit` und damit auch in
`GET /data-sources/audit` (nur Admin). Seine Spalte fasst Actor-IDs bis 64 Zeichen. Wer das
Protokoll trennen will, gibt ein eigenes `AuditLogInterface` an.

### Rollen und Personen

Skizze für Laravel mit Rollen am Benutzer. Mit der Laravel-Integration genügt der Klassenname in
`config/wrkflw.php` unter `approvers`, die Verdrahtung oben entfällt ([`docs/laravel.md`](laravel.md)):

```php
final class LaravelApprovers implements ApproverResolverInterface
{
    public function rolesOf(Actor $actor): array
    {
        // Die Laravel-Integration schickt `user:7`, mit `user` aus der Morph-Map der App
        // (ohne sie: die ID, die du selbst vergibst). Andere Modelle haben hier keine Rolle.
        [$model, $key] = explode(':', $actor->id, 2) + [1 => ''];

        return $model === 'user' ? User::find($key)?->roles->pluck('key')->values()->all() ?? [] : [];
    }

    public function isSamePerson(string $actorId, string $otherActorId): bool
    {
        return false; // jede Person hat genau eine ID
    }
}
```

`isSamePerson()` braucht, wer dieselbe Person unter mehreren IDs kennt, etwa als Konto
(`user:7`) und über einen persönlichen Formular-Link (`person:12`).

**Wichtig für das Vier-Augen-Prinzip:**

- Der `Actor` muss die echte Person sein. Teilen sich viele eine ID (ein API-Schlüssel,
  «anonym»), hält die Engine sie für eine Person und sperrt nach dem Einreichen alle.
- Die REST-API gibt den `Actor` selbst weiter. Wer `handleEvent()` direkt aufruft, gibt ihn
  als letztes Argument mit; ohne ihn weiss die Engine nicht, wer eingereicht hat.
- Als eingereicht gilt, was über ein Ereignis kommt. Wer Werte nur beim Start mitgibt
  (`context`), zählt nicht als Einreicher und darf freigeben, wenn jemand anders das Formular
  absendet.
- Entfernt der Host eine Person ([ADR 21](adr/0021-person-entfernen.md)), steht an ihren Freigaben ein Pseudonym
  (`erased:…`), das auch `isSamePerson()` bekommt. Mit einem neuen Konto erkennt die Engine sie nicht wieder.
- Eine Liste der Rollen macht aus dem Textfeld im Editor eine Auswahl ([Vorgaben für den Editor](editor-vorgaben.md#rollen-zur-auswahl)).
- Ob es eine Rolle gibt, kann die Engine nicht wissen. Eine eigene `StepRuleInterface` kann
  das beim Speichern der Definition prüfen.

## Entscheiden

```php
$engine->approve($approvalId, $actor, 'In Ordnung');
$engine->reject($approvalId, $actor, 'Beleg fehlt');
```

| Ausnahme | API | Grund |
| --- | --- | --- |
| `ApprovalDeniedException` | 403 `approval_denied`, `details.reason` | `submitter` (selbst eingereicht) oder `other_level` (andere Stufe entschieden); `role` nur für Admins ohne die Rolle |
| `InvalidStateException` | 409 `invalid_state` | schon entschieden, abgebrochen oder neu angefragt |
| `InputRejectedException` | 422 `input_rejected` | Kommentar über 2000 Zeichen |
| `NotFoundException` | 404 | unbekannte Freigabe; über die API auch bei fehlender Rolle, damit niemand fremde Freigaben erraten kann |

Ein Doppelklick (gleiche Person, gleicher Entscheid) liefert den aktuellen Stand ohne Fehler.

## REST-API

| Route | Inhalt |
| --- | --- |
| `GET /approvals` | offene Freigaben der eigenen Rollen, älteste Frist zuerst; `limit`, `offset` |
| `GET /approvals/{id}` | eingereichte Angaben, frühere Entscheide, `canDecide`, `blockedReason`, `rejectContinues` |
| `POST /approvals/{id}/approve`, `…/reject` | `{ "comment": "…" }`, optional |

`GET /capabilities` meldet `approvals`; `GET /instances/{id}/current-step` nennt an einem
Freigabeschritt die offene Freigabe. Vertrag: [`openapi.yaml`](openapi.yaml), für
Oberflächen [`schritt-ui.md`](schritt-ui.md).

- Die Liste enthält auch Freigaben, die man wegen des Vier-Augen-Prinzips nicht entscheiden
  darf; den Grund nennt die Detailansicht.
- Das Admin-Recht erlaubt das Ansehen, nicht das Entscheiden.
- Werte von Feldern mit `sensitive: true` gibt die API niemandem aus, auch Admins nicht: weder
  in der Detailansicht noch im `context` von `GET /instances/{id}` und `current-step`, auch
  nicht über verknüpfte Abläufe (`subWorkflow.context`). Einzige Ausnahme: `current-step`
  liefert einem offenen Formular die Felder zurück, die es selbst abfragt, etwa nach «Zurück».
  Platzhalter in Mails und Aktionen erhalten die Werte weiterhin. Schreibt eine eigene Aktion
  einen heiklen Wert unter anderem Namen in den Kontext, erkennt die Engine das nicht.
- Den Verlauf (`GET /instances/{id}/history`) sehen ohne Guard der Host-App nur Admins; sollen auch
  andere den Grund einer Ablehnung lesen, gibt der Guard die Route frei (#83).
- Der Verlauf nennt Person und Kommentar eines Entscheids nur Admins, Personen mit der Rolle
  dieser oder einer späteren Stufe und allen, die eingereicht haben. Andere sehen den Entscheid
  ohne `actorId`, `actorName` und `comment`.

## Oberfläche

`<wf-approvals>` («Meine Freigaben») und `<wf-approval>` (Angaben, Entscheid mit Rückfrage und
Kommentar) stehen als Web Components bereit:
[`workflow-elements`](../frontend/projects/workflow-elements/README.md). Eingereichte Dateien
verlinken sie nur, wenn die Host-App mit `fileUrl` eine Adresse liefert; den Zugriff darauf prüft
die Host-App. Der Wert dahinter ist eine ungeprüfte Eingabe; eine fremde Herkunft verlinken sie nur, wenn
`fileOrigins` sie nennt. In Angular: `workflowApprovalRoutes`, `<wf-my-approvals>` und `<wf-approval-detail>` aus
[`workflow-client`](../frontend/projects/workflow-client/README.md#freigaben). Ausprobieren: in beiden
[Demos](demo.md).

**Dateien prüft die Host-App.** Die Engine speichert zu einem Datei-Feld nur den Wert und prüft bei Pflichtfeldern,
dass er nicht leer ist. Wer ein Ereignis direkt an die API schickt, kann jeden Text einreichen. Die Host-App prüft
darum beim Absenden, dass der Wert eine Datei bezeichnet, die sie für diesen Durchlauf angenommen hat, und beim
Ausliefern, dass die Person sie sehen darf.

## Benachrichtigen

`ApprovalListenerInterface` bekommt `requested()` und `decided()`, nachdem der Stand
gespeichert ist. Hat die Ablehnung einen eigenen Weg, läuft der Durchlauf
bei `decided()` noch: Massgebend ist `$approval->state`, nicht der Status des Durchlaufs. Dort nur einen Job einreihen: Ein Fehler hält den Ablauf nicht auf (er steht
ohne Text im Verlauf), und ein durch einen Absturz verlorener Aufruf kommt nicht wieder.

Erinnerung und Eskalation gehören noch nicht zur Engine. Eine Host-App kann überfällige
Freigaben mit `openFor($roles)` finden (älteste Frist zuerst, `isOverdue($now)`).

## Grenzen

- Stufen zählen je Ablauf. Freigaben in einem verknüpften Ablauf sind eigene Stufen; wer im
  einen eingereicht hat, gibt aber auch im anderen nicht frei.
- Wird ein verknüpfter Ablauf abgelehnt, geht der übergeordnete weiter; er erkennt es an
  `subWorkflow.status == "rejected"`.
