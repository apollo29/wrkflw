# Daten und Betrieb

Für alle, die eine Host-App mit wrkflw betreiben. In Laravel genügt meist die Konfiguration, siehe auch
[Laravel-Integration](laravel.md).

## Inhalte verschlüsseln

Seit 4.1 kann die Engine Eingaben und freie Texte verschlüsselt speichern
([ADR 22](adr/0022-inhalte-verschluesseln.md)). Ohne Einschalten ändert sich nichts, und eine Migration braucht es
nicht.

**Laravel:** `WF_ENCRYPT=true` in `.env`. Hat die App `config/wrkflw.php` schon veröffentlicht, dort unter
`storage` ergänzen:

```php
'encrypt' => env('WF_ENCRYPT', false),
```

Verschlüsselt wird mit dem `APP_KEY`, wie bei `Crypt`. Ein eigener Schlüssel oder einer je Mandant geht über eine
eigene Bindung; sie gilt immer, unabhängig von `storage.encrypt`:

```php
$this->app->scoped(ContentCipherInterface::class, MeinCipher::class);
```

**Ohne Laravel:** eine Klasse mit `WorkflowEngine\Contracts\ContentCipherInterface` schreiben und **allen fünf**
Ablagen mitgeben:

```php
$workflows = new DatabaseWorkflowRepository($db, $clock, cipher: $cipher);
$approvals = new DatabaseApprovalRepository($db, $clock, cipher: $cipher);
$tasks = new DatabaseTaskRepository($db, $clock, cipher: $cipher);
$store = new DatabaseDataSourceStore($db, $clock, cipher: $cipher);          // Protokoll
$publications = new DatabasePublicationRepository($db, $clock, cipher: $cipher);
```

`seal()` und `open()` erhalten neben dem Inhalt den Zweck (`ContentPurpose`): Ablage, Feld und ID. Er gehört in die
Verschlüsselung, bei AEAD-Verfahren als zusätzliche Daten:

```php
sodium_crypto_aead_xchacha20poly1305_ietf_encrypt($plaintext, $purpose->toString(), $nonce, $key);
```

So fällt auf, wenn jemand in der Datenbank einen Inhalt in einen anderen Durchlauf kopiert. Die Umsetzung für Laravel
macht das schon. Im Verlauf bindet der Zweck an den Durchlauf, im Protokoll an das Objekt, nicht an den einzelnen
Eintrag.

Eine eigene Ablage der App muss selbst verschlüsseln. Die veralteten `Pdo…`-Klassen können es nicht.

### Was verschlüsselt ist und was nicht

| Verschlüsselt | Lesbar |
| --- | --- |
| Kontext des Durchlaufs: Eingaben, Startangaben, Ergebnisse, Angaben aus Unter-Abläufen | wer gestartet und eingereicht hat (ID), Verweise zwischen Eltern- und Unter-Ablauf |
| Fehlertext am Durchlauf | Bezug (`subject_type`, `subject_id`), Schritt, Status, Zeiten |
| Einzelheiten im Verlauf | Art und Zeit des Eintrags, bei Entscheiden die ID der Person |
| Kommentare an Freigaben, auch als Grund im Durchlauf | Titel, Rolle, Stufe, Frist, ID und Name der entscheidenden Person |
| Kommentare an [Aufgaben](aufgaben.md) | Titel, Rolle, Frist, ID und Name der Person, die sie erledigt hat |
| Einzelheiten im Protokoll | Person, Aktion, Objekt und Zeit |
| feste Eingaben veröffentlichter Abläufe | Name, Titel und Beschreibung der Veröffentlichung, Definitionen, Vorlagen, Trigger |

Ausserhalb der Tabellen `wf_*` verschlüsselt der Port nichts, auch nicht, was ein Ablauf in eigene Tabellen der App
schreibt. Für Log und Queue gilt der nächste Abschnitt.

### Log und Queue

**Log.** Die Engine schreibt keine Eingaben ins Log, sondern IDs, Schritt und die Meldung des Fehlers. Von
Datenbankfehlern stehen in Log und Verlauf nur Klasse, SQLSTATE und Fehlernummer, denn Abfrage und Meldung des Treibers
nennen Werte. Mehr steht im Log der Datenbank. Zwei Wege bleiben:

- Scheitern ein Trigger, sein Start oder ein Durchlauf ausserhalb einer Aktion, steht die Meldung im Log
  (`workflow.trigger_…_failed`, `workflow.advance_failed`), beim Start eines Triggers auch der Bezug. Eigene Trigger,
  Datenmodelle und Funktionen für Ausdrücke sollen darum keine Werte in ihre Meldungen schreiben.
- Scheitert die Aktion eines interaktiven Schritts, wirft die Engine `ActionFailedException`. Ihre Meldung ist
  neutral, aber der ursprüngliche Fehler hängt, auch ein Datenbankfehler samt Werten, als `getPrevious()` daran und kann Werte enthalten. Über die API kommt
  er nicht ins Log. Ruft die App `handleEvent()` selbst auf und meldet die Ausnahme, schreibt Laravel ihn mit.

Fehler automatischer Aktionen kommen nicht ins Log. Sie stehen, verschlüsselt, am Durchlauf und im Verlauf.

**Queue (Laravel).** Mails aus Abläufen sind immer verschlüsselte Jobs, auch ohne `storage.encrypt`, und bleiben es in
`failed_jobs`. Verwendet wird der `APP_KEY`, auch wenn die App einen eigenen `ContentCipherInterface` bindet. Lesbar
ist in `failed_jobs` der Fehlertext der Zustellung; manche Mailserver nennen darin die Adresse. Eigene Jobs, die Werte
aus einem Durchlauf mitnehmen, brauchen `Illuminate\Contracts\Queue\ShouldBeEncrypted`; besser nehmen sie nur die
ID mit.

### Vor dem Einschalten

1. **Schlüssel sichern**, getrennt von der Datenbank. Ohne ihn sind die Inhalte verloren.
2. **Eigene Abfragen prüfen:** SQL auf `context`, `detail`, `last_error` oder `comment` sieht nur noch
   verschlüsselten Text. Über die Engine und ihre API kommt alles wie bisher.
3. **Überall gleichzeitig einschalten:** Web, Scheduler und Queue brauchen denselben Stand und Schlüssel.
4. **Bestand:** Einschalten verschlüsselt nichts nachträglich. Ein laufender Durchlauf wird verschlüsselt, wenn die
   Engine ihn das nächste Mal speichert. **Im Klartext bleiben alte, beendete Durchläufe und alle alten Einträge in
   Verlauf, Freigaben und Protokoll**, auch jene von Durchläufen, die noch laufen. Lesbar für die Engine bleibt alles.

### Schlüssel wechseln

Den alten Schlüssel weiter zum Lesen angeben, in Laravel in `APP_PREVIOUS_KEYS`. **Er muss dort bleiben:**
`wrkflw:rotate-secrets` verschlüsselt nur die Zugangsdaten der Datenquellen neu, nicht die Inhalte der Durchläufe.

### Wenn sich etwas nicht entschlüsseln lässt

Die Engine wirft `ContentCipherException` mit dem Ort, etwa «Durchlauf 4f1c…», ohne den Wert. Der Durchlauf bleibt,
wie er ist: Er wird nicht `failed` und verbraucht keine Versuche. Der Hintergrundlauf meldet ihn im Log
(`workflow.unreadable`, eine Zeile je Lauf mit Anzahl und den ersten zehn IDs), nicht im Verlauf, und arbeitet die
übrigen ab. In der Übersicht steht er weiter als laufend, dazu «Inhalt nicht lesbar seit …» (REST: `blockedSince`); dasselbe
gilt, wenn sich ein Durchlauf gerade nicht verschlüsseln lässt. Den Grund nennt nur das Log. Der Hinweis
erscheint nur bei Durchläufen, die der Hintergrundlauf anfasst: Wartet einer auf ein Formular oder läuft sein Timer noch, steht
nichts. Ohne Hinweis heisst darum nicht, dass alles lesbar ist. Er verschwindet, sobald
der Durchlauf wieder gespeichert wird. Listen zeigen anstelle des unlesbaren Inhalts einen Hinweis. Stimmt der Schlüssel wieder, läuft er von selbst weiter, spätestens nach Ablauf der Lease.

Was unterdessen gespeichert wurde, ist mit dem falschen Schlüssel verschlüsselt: neue Durchläufe und alte, noch
lesbare, die weiterliefen. Er muss danach zum Lesen weiter angegeben sein (`APP_PREVIOUS_KEYS`).

`erase-subject` löscht auch, was sich nicht mehr entschlüsseln lässt. `forget` funktioniert auch ohne passenden Schlüssel. Nur mit `--clear-comments` bricht es ab und nennt den Eintrag,
bevor sich etwas ändert.

Fällt der Dienst erst aus, nachdem `start()` den Durchlauf angelegt hat, wirft `start()` zwar, aber der
Hintergrundlauf führt ihn weiter. Seine ID steht dann in `ContentCipherException::$createdInstanceId`. Ein zweiter
Versuch legte einen weiteren Durchlauf an.

Fällt ein Schlüsseldienst genau dann aus, wenn ein Unter-Ablauf sein Ergebnis übergibt, wartet der Eltern-Ablauf noch. Der
Hintergrundlauf holt die Rückgabe nach ([unten](#verlorene-rückgaben-von-unter-abläufen)).

Dasselbe wie bei einem falschen Schlüssel passiert, wenn die Verschlüsselung wieder ausgeschaltet wird:
Verschlüsselte Durchläufe lassen sich dann nicht mehr lesen.

## Ausdrücke in Abläufen

Bedingungen (`when`, in «Daten schreiben» `wenn`) und Zeitpunkte (`until`) folgen beim Veröffentlichen und beim Ausführen derselben Regel:

| Erlaubt | |
| --- | --- |
| Zugriff | `context['feld']`, `context['a']['b']`, `now` |
| Vergleich und Logik | `==` `!=` `===` `!==` `<` `>` `<=` `>=`, `and` `or` `xor` `not`, `&&` `\|\|` `!`, `? :`, `??` |
| Rechnen | `+` `-` `*` `/` `%` `**`, Bit-Operatoren |
| Text | `~`, `contains`, `starts with`, `ends with`, `matches` mit festem Muster |
| Listen | `in`, `not in`, `[1, 2]`, `{'a': 1}`, `1..5` mit festen ganzen Zahlen |
| Funktionen | `days()`, `hours()`, `minutes()` und was die App freigibt |

Der Zugriff mit Punkt (`context.feld`) gehört nicht dazu. Dazu kommen vier Grenzen:

| Grenze | Vorgabe | `ExpressionLimits` | Laravel (`config/wrkflw.php`) |
| --- | --- | --- | --- |
| Zeichen je Ausdruck | 4000 | `maxLength` | `expressions.max_length` |
| Werte in allen Listen und Bereichen eines Ausdrucks zusammen | 1000 | `maxValues` | `expressions.max_values` |
| Zeichen je Muster von `matches` | 500 | `maxPatternLength` | `expressions.max_pattern_length` |
| Zeichen des Textes, den `matches` vergleicht | 10 000 | `maxTextLength` | `expressions.max_text_length` |

Ohne Laravel: `new SymfonyExpressionEvaluator($clock, $providers, new ExpressionLimits(maxValues: 2000))`. **Freigegebene Funktionen**
verantwortet die App: Die Grenzen gelten nicht für das, was eine Funktion tut oder zurückgibt.

Die Länge des Textes zeigt sich erst beim Ausführen, die übrigen Grenzen schon beim Veröffentlichen. Was der Assistent im Editor
erzeugt, ist zulässig, ausser ein sehr langer Vergleichswert macht den Ausdruck länger als erlaubt. `wenn` wird beim Veröffentlichen
und vom Prüfbefehl geprüft, wenn die Aktion des Schritts `write_data` heisst; hat die App sie unter einem anderen Namen registriert,
gilt dieselbe Regel erst beim Ausführen.

**Nach einem Update prüfen,** am besten zuerst auf einer Kopie der Datenbank:

```bash
php artisan wrkflw:check                                          # Laravel, je Mandant mit --connection/--prefix
php vendor/apollo29/workflow-engine/backend/bin/check-definitions.php
```

Der Befehl nennt Ausdrücke ausserhalb der Regel in aktiven Versionen und in solchen mit Durchläufen, die laufen oder fehlgeschlagen sind und
sich fortsetzen lassen; beide Zahlen stehen getrennt da. Er ändert nichts und zeigt keine Daten aus Durchläufen. Exit-Code: 0 alles
zulässig, 1 Treffer, 2 nicht geprüft. Ohne Laravel zeigt `WF_EXPRESSIONS` auf eine PHP-Datei, die den
`SymfonyExpressionEvaluator` der App zurückgibt, falls sie Funktionen freigibt oder Grenzen setzt.

Ein Treffer in einer aktiven Version braucht eine korrigierte Version. **Laufende Durchläufe behalten ihre Version:** Erreichen sie einen
solchen Ausdruck, enden sie als fehlgeschlagen. Überschreitet er nur eine Grenze, diese erhöhen, bis sie fertig sind; bereits
fehlgeschlagene lassen sich danach fortsetzen.

## Wartezeiten und Zeitumstellung

- **Minuten und Stunden sind vergangene Zeit:** Eine Wartezeit von drei Stunden dauert auch in der Nacht der Zeitumstellung drei
  Stunden. Dasselbe gilt für Wiederholungen und den Hintergrundlauf.
- **Ganze Tage sind Kalendertage** in der Zeitzone der Anwendung: Wartezeit, Takt und Sperrfrist eines Triggers und die Frist von
  Freigaben und Aufgaben enden zur selben Uhrzeit. 24 Stunden gelten als ein Tag.
- **In `until`** sind `days()`, `hours()` und `minutes()` immer Sekunden; `days(1)` sind also genau 24 Stunden.
- **Ein Zeitpunkt** liegt in den Jahren 1000 bis 9999. Ergibt `until` oder die Wartezeit etwas anderes, endet der Durchlauf als fehlgeschlagen.
- **Endet die Sommerzeit,** gibt es eine Stunde doppelt, und die Datenbank unterscheidet sie nicht. Was in dieser Nacht abläuft,
  kann darum bis zu einer Stunde später enden. Läuft die Anwendung in UTC, kommt das nicht vor.

## Fehlgeschlagene Durchläufe fortsetzen

Ist die Ursache behoben, etwa ein Dienst wieder erreichbar, geht ein fehlgeschlagener Durchlauf am selben Schritt weiter
([ADR 25](adr/0025-fortsetzen.md)): in der Übersicht unter «Verlauf» mit «Fortsetzen», über REST mit
`POST /instances/{id}/resume` oder im Code:

```php
$instance = $engine->resume($instanceId, $actor);   // Actor|null, steht mit ID im Verlauf
```

- **Die gescheiterte Aktion läuft nochmals**, mit frischer Zahl an Versuchen und unverändertem Kontext. Hat sie vor dem Fehler
  schon etwas bewirkt, geschieht das ein zweites Mal. Frühere Schritte laufen nicht nochmals.
- **Lässt sich die Bedingung eines Übergangs nicht auswerten,** endet der Durchlauf ebenfalls als fehlgeschlagen. Der Grund nennt Schritt
  und Ziel. Beim Fortsetzen läuft die Aktion dieses Schritts nochmals, und eine Wartezeit beginnt von vorn.
  `start()`, `continueStart()` und `resume()` werfen dann keine Ausnahme, sondern geben den fehlgeschlagenen Durchlauf zurück; im
  eigenen Code darum `$instance->status` prüfen. Für `handleEvent()`, `approve()`, `reject()` und `completeTask()` gilt das, wenn es
  einen folgenden automatischen Schritt trifft. Lässt sich die Bedingung am Formular, an der Freigabe oder an der Aufgabe selbst
  nicht auswerten, werfen sie `ExpressionException` (422), und der Durchlauf bleibt, wo er ist.
  Über REST antwortet der Start mit 201 und `status: failed`. Ein Trigger zählt den Durchlauf als gestartet, und die Sperrfrist gilt.
  Trifft es nach dem Ende eines Unter-Ablaufs den Eltern-Ablauf, endet dieser als fehlgeschlagen; der Aufruf am Unter-Ablauf gelingt.
- **Von selbst** setzt die Engine nichts fort. Rufen zwei Personen zugleich auf, gibt es eine Fortsetzung; die andere erhält
  `InvalidStateException` (409).
- **Nicht fortsetzen** lassen sich abgebrochene und abgelehnte Durchläufe, solche mit gelöschten Inhalten und solche, deren
  Definition fehlt.
- **Ist der Ablauf ausgeschaltet**, geht es trotzdem: Ausschalten verhindert nur neue Starts. Der Durchlauf behält seine
  Version; eine Korrektur an der Definition wirkt erst in neuen Durchläufen.
- **Ein Unter-Ablauf**, dessen Fehler der Eltern-Ablauf schon übernommen hat, läuft für sich weiter. Sein Ergebnis geht
  nirgends hin, und der Eltern-Ablauf hört nichts mehr davon. Soll das Ganze nochmals laufen, den Eltern-Ablauf ansehen.

Soll er nicht weiterlaufen, lässt er sich abbrechen, auch mit `$engine->cancel()`. Danach ist er endgültig beendet.

**Rechte:** ohne Guard das Admin-Recht. In Laravel gilt die eigene Regel `wrkflw.resume`.

### Verlorene Rückgaben von Unter-Abläufen

Bricht ein Prozess ab, nachdem ein Unter-Ablauf beendet ist und bevor der Eltern-Ablauf davon weiss, wartet dieser. Der
Hintergrundlauf sucht seit 4.1 solche Eltern-Abläufe und gibt ihnen das Ergebnis, auch bei mehreren Prozessen genau einmal.
Ist der Unter-Ablauf gelöscht oder geleert, gilt er als «abgebrochen».

Das betrifft auch Durchläufe, die seit einer früheren Version so stehen: Sie gehen mit dem ersten Lauf nach dem Update
weiter, höchstens so viele je Lauf wie fällige Durchläufe. Dabei können Mails hinausgehen. Wer sie vorher ansehen will,
fragt vor dem Update ab (MariaDB, MySQL):

```sql
SELECT p.id, p.definition_id, p.current_step, p.updated_at, c.status AS unterablauf
FROM wf_instance p
LEFT JOIN wf_instance c ON c.id = JSON_UNQUOTE(JSON_EXTRACT(p.context, '$.__awaitWorkflow'))
WHERE p.status = 'waiting_event'
  AND JSON_EXTRACT(p.context, '$.__awaitWorkflow') IS NOT NULL
  AND (c.id IS NULL OR c.status IN ('completed', 'failed', 'cancelled', 'rejected'));
```

Was nicht weitergehen soll, vor dem Update abbrechen.

**Eigene Ablagen** der Durchläufe setzen dafür `WaitingParentsInterface` um und für den Hinweis «Inhalt nicht lesbar»
`BlockedInstancesInterface`; ihre Liste füllt `InstanceSummary::$resumable` und `$blockedSince`. Ohne das bleibt es beim
Verhalten von 4.0.

## Alle Inhalte eines Subjekts löschen

Löscht die App ein Subjekt, etwa eine Person oder einen Vertrag, löscht sie hier mit einem Aufruf alles, was seine
Durchläufe enthalten ([ADR 23](adr/0023-inhalte-eines-subjekts-loeschen.md)):

```php
use WorkflowEngine\Privacy\SubjectEraser;

// Dieselben Ablagen wie für die Engine; in Laravel app(SubjectEraser::class)
$eraser = new SubjectEraser($workflowRepository, $approvalRepository, $auditLog, $taskRepository);
$report = $eraser->erase('person', '17', 'Löschbegehren');   // nur Anzahlen
$ids = $eraser->related('person', '17');                     // siehe «Andere Subjekte»
```

In Laravel auch `php artisan wrkflw:erase-subject person 17 --reason=Löschbegehren`. Für Durchläufe ohne Typ steht
`null`, im Befehl `""`.

| | Danach |
| --- | --- |
| Eingaben, Fehlertexte, Kommentare zu Freigaben samt Kopie im Protokoll, Kommentare zu Aufgaben | gelöscht |
| Verlauf | bleibt mit Art, Schritt, Zeit und technischen Angaben, ohne Feldnamen und Meldungen |
| Laufende Durchläufe, auch Unter-Abläufe | «abgebrochen», mit dem Grund im Verlauf; offene Freigaben und Aufgaben geschlossen |
| Beendete Durchläufe | Status und Zeiten unverändert |
| Bezug, Definition, Version, IDs handelnder Personen | bleiben; Personen entfernt `forget` |

1. **Zuerst neue Starts verhindern**, auch durch Trigger, und das Subjekt nicht gleichzeitig
   [umhängen](#durchläufe-auf-ein-anderes-subjekt-umhängen). Der Aufruf lässt sich beliebig wiederholen.
2. **Der Grund bleibt lesbar.** Er darf keine Angaben zur Person enthalten.
3. **In einer Transaktion der App** gilt beides zusammen oder nichts. Die Transaktion danach kurz halten: Bis zum
   Commit warten die Durchläufe des Subjekts, auf MySQL und MariaDB vereinzelt auch jene anderer Subjekte. Bei einem
   Deadlock wiederholt die App ihre Transaktion.

Aktionen laufen keine, und Mails gehen keine hinaus. Hat ein anderer Prozess einen Durchlauf in
diesem Moment schon geladen, kann aber noch eine Aktion mit den alten Werten laufen, auch kurz nach dem Aufruf. Es
bleibt bei dieser einen, und ihr Ergebnis wird nicht gespeichert.

**Andere Subjekte.** Ein Eltern- oder Unter-Ablauf mit einem anderen Bezug kann Kopien der Eingaben enthalten. Er behält
seinen Inhalt. Der Bericht nennt die Anzahl (`related`), `related()` die IDs, vor und nach dem Löschen; die App entscheidet.
Wartete ein geleerter Durchlauf auf einen solchen Unter-Ablauf, ist dieser abgebrochen. Wartet umgekehrt ein solcher
Eltern-Ablauf, geht er mit dem nächsten Hintergrundlauf nach Ablauf der Lease weiter, wie nach einem abgebrochenen
Unter-Ablauf. In einer Transaktion, in der die App vorher schon gelesen hat, können auf MySQL und MariaDB eben erst
gestartete Unter-Abläufe in der Liste fehlen; nach dem Commit nennt `related()` sie. Bei Unter-Abläufen aus der Zeit vor 4.1, auf die niemand wartete, kennt die Engine nur den letzten.

**Nicht betroffen** sind wartende und gescheiterte Mails in der Queue, das Log, Sicherungen und die Tabellen der App.

**Die Ablage der Aufgaben** muss mitgegeben sein, sobald es welche gibt, sonst bleiben ihre Kommentare stehen; in Laravel ist sie es.

**Eigene Ablagen** müssen `SubjectEraserInterface` erfüllen, jene der Durchläufe `SubjectInstancesInterface`,
jene der Freigaben `SubjectApprovalsInterface`. Sonst bricht der
Aufruf ab, bevor sich etwas ändert.

## Durchläufe auf ein anderes Subjekt umhängen

Führt die App doppelte Datensätze zusammen, hängt sie die Durchläufe des alten mit einem Aufruf um
([ADR 24](adr/0024-subjekt-umhaengen.md)):

```php
use WorkflowEngine\Instance\SubjectMover;

// Dieselbe Ablage wie für die Engine; in Laravel app(SubjectMover::class)
$count = (new SubjectMover($workflowRepository))->move('person', '17', 'person', '42');
```

In Laravel auch `php artisan wrkflw:move-subject person 17 person 42`. Für Durchläufe ohne Typ steht `null`, im Befehl
`""`.

Es ändert sich nur der Bezug, bei laufenden und beendeten Durchläufen samt Unter-Abläufen mit demselben Subjekt. Laufende
gehen normal weiter, und Übersicht, Filter, Freigaben und Aufgaben zeigen das neue Subjekt. Löschen über das neue Subjekt erfasst
danach auch, was vom alten kam.

1. **Zuerst neue Starts mit dem alten Subjekt verhindern**, auch durch Trigger. Der Aufruf lässt sich beliebig wiederholen.
2. **In einer Transaktion der App** gilt beides zusammen oder nichts. Die Sperren halten dann bis zum Commit; bei einem
   Deadlock wiederholt die App ihre Transaktion.
3. **Nicht gleichzeitig mit dem Löschen desselben Subjekts.** Sonst leert `erase()` nur, was noch am alten hängt, und meldet
   trotzdem Erfolg; der Bericht kann das nicht erkennen. Ist es doch geschehen, danach auch das neue Subjekt löschen.
4. **Nie zwei gegenläufige Umhängungen zugleich** (17 → 42 und 42 → 17): Danach ist offen, welcher Durchlauf wo hängt, und
   ein Aufruf kann mit `SubjectMoveException` abbrechen.
5. **Typ und ID fassen je 64 Zeichen.** Längere lehnt der Aufruf ab, bevor sich etwas ändert.

**Die App hängt selbst um**, was die Engine nicht kennt:

- **IDs in den Eingaben:** Führt ein Ablauf die alte ID als Eingabe, bleibt sie dort. Lädt er damit später ein Datenmodell,
  muss die App die alte ID noch auflösen oder den Durchlauf abbrechen und neu starten.
- **Eigene Tabellen** mit Bezug auf das alte Subjekt, auch solche, die ein Ablauf beschrieben hat, und Regeln, die sie für
  den Zugriff auf Durchläufe verwendet.
- **Wartefristen von Triggern** (`wf_trigger_lock`) gelten weiter für das alte Subjekt. Ein Trigger mit Wartefrist kann für
  das neue darum früher wieder starten, als er es für das alte getan hätte.
- **Mails und Jobs in der Queue** und Aktionen, die in diesem Moment laufen, verwenden noch das alte.

Das Protokoll der Engine nennt kein Subjekt. Der Aufruf schreibt nichts in den Verlauf; die App protokolliert ihn selbst,
wenn sie das braucht.

**Eigene Ablagen** der Durchläufe müssen `SubjectMoverInterface` erfüllen, sonst bricht der Aufruf ab, bevor sich etwas ändert.
