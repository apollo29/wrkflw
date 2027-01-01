# Changelog

Alle nennenswerten Änderungen an diesem Projekt. Format nach
[Keep a Changelog](https://keepachangelog.com/de/1.1.0/), Versionen nach
[SemVer](https://semver.org/lang/de/). Jede Änderung an einem Port oder an der Form der
HTTP-API ist eine neue Hauptversion (Q-10).

Die Einträge bis 2.3.1 stehen im CHANGELOG auf `main`.

## [Unreleased]

## [4.1.2] – 2027-01-01

Korrekturen für Wartezeiten, Bedingungen und Unter-Abläufe, dazu eine feste Regel für Ausdrücke. Wer von 4.0 kommt, geht direkt auf
4.1.2: [Leitfaden 4.0 → 4.1](https://github.com/apollo29/wrkflw/blob/v4.1.2/docs/migration-v4.1.md).

### Was zu tun ist

1. **Aktualisieren:** Engine und Client, in Laravel dazu `php artisan vendor:publish --tag=wrkflw-assets --force`, falls das nicht von
   selbst läuft. Von 4.1.0 und 4.1.1 her braucht es keine Migration.
2. **Ausdrücke prüfen:** `php artisan wrkflw:check` ausführen, ohne Laravel `bin/check-definitions.php`, am besten zuerst auf einer Kopie
   der Datenbank. Der Befehl nennt Ausdrücke in aktiven Abläufen sowie in laufenden und fehlgeschlagenen, fortsetzbaren Durchläufen, die
   nicht mehr zulässig sind. Er ändert nichts. Was der Assistent im Editor erzeugt, ist zulässig, ausser ein Vergleichswert macht den
   Ausdruck länger als 4000 Zeichen. Vorgehen bei Treffern:
   [`docs/betrieb.md`](https://github.com/apollo29/wrkflw/blob/v4.1.2/docs/betrieb.md#ausdrücke-in-abläufen).
3. **Eigener Code:** Wer `start()` aufruft, prüft danach `$instance->status` (siehe «Geändert»).

### Hinzugefügt

- **Prüfbefehl** `wrkflw:check` und `bin/check-definitions.php` für Ausdrücke in gespeicherten Abläufen.
- **Grenzen für Ausdrücke** sind einstellbar: `ExpressionLimits`, in Laravel `expressions` in `config/wrkflw.php`.

### Geändert

- **Ausdrücke** in Bedingungen und Zeitpunkten haben eine feste Liste erlaubter Operatoren und eine Höchstlänge von 4000 Zeichen. Bereiche
  wie `1..5` brauchen feste ganze Zahlen, Listen und Bereiche haben zusammen höchstens 1000 Werte, und `matches` braucht ein festes Muster
  bis 500 Zeichen und vergleicht Texte bis 10 000 Zeichen. Der Zugriff mit Punkt (`context.feld`) gehört nicht dazu. Beim Veröffentlichen und beim
  Ausführen gilt dasselbe.
- **«Daten schreiben»:** Die Bedingung in `wenn` wird beim Veröffentlichen mitgeprüft, sofern die Aktion `write_data` heisst. Ein Ablauf mit
  einem ungültigen `wenn` lässt sich darum neu nicht mehr veröffentlichen, bis es korrigiert ist.
- **`start()` gibt einen fehlgeschlagenen Durchlauf zurück** statt eine Ausnahme zu werfen, wenn sich die Bedingung eines Übergangs nicht
  auswerten lässt. Host-Apps prüfen darum `$instance->status`. Dasselbe gilt für `continueStart()`, `resume()` und, wenn es einen
  folgenden automatischen Schritt trifft, für `handleEvent()`, `approve()`, `reject()` und `completeTask()`. Lässt sich die Bedingung am
  Formular, an der Freigabe oder an der Aufgabe selbst nicht auswerten, bleibt es bei der `ExpressionException`.
  Über REST antwortet der Start in diesem Fall mit 201 und `status: failed` statt mit 422. Ein Trigger zählt ihn als gestartet, und
  die Sperrfrist gilt.
- **Release:** Release-Seite und npm-Pakete entstehen nur noch, wenn Versionsangaben und CHANGELOG zum Tag passen und der
  Commit im Versions-Branch liegt (#131). Vorgehen: [`docs/veroeffentlichen.md`](https://github.com/apollo29/wrkflw/blob/v4.1.2/docs/veroeffentlichen.md).

### Behoben

- **Zeitumstellung:** Minuten und Stunden zählen als vergangene Zeit, ganze Tage als Kalendertage. Das gilt für Wartezeiten,
  Wiederholungen, Trigger und den Hintergrundlauf. Einzelheiten:
  [`docs/betrieb.md`](https://github.com/apollo29/wrkflw/blob/v4.1.2/docs/betrieb.md#wartezeiten-und-zeitumstellung).
- **Bedingungen an Übergängen:** Lässt sich eine nicht auswerten, endet der Durchlauf als fehlgeschlagen, mit Schritt und Ziel als Grund.
  Er lässt sich fortsetzen oder abbrechen wie andere fehlgeschlagene Durchläufe. Trifft es nach dem Ende eines Unter-Ablaufs den
  Eltern-Ablauf, endet dieser so; der Aufruf am Unter-Ablauf gelingt.
- **Wartezeiten:** Ein Zeitpunkt aus `until` oder `delaySeconds` liegt in den Jahren 1000 bis 9999. Sonst endet der Durchlauf als
  fehlgeschlagen, mit Grund.

### Installieren und zurück

- `composer require apollo29/workflow-engine:^4.1.2`, mit Angular dazu `npm install @apollo29/workflow-client@^4.1.2`. Beide npm-Pakete
  kommen aus GitHub Packages (Token mit `read:packages`); die Dateien hängen auch am Release `client-v4.1.2`.
- Zurück auf 4.1.1 geht ohne Eingriff in die Datenbank.

## [4.1.1] – 2026-12-23

Vervollständigt 4.1.0: richtige Versionsangaben, Leitfaden zum Umstieg und eine Korrektur im Editor. Wer von 4.0 kommt, geht direkt
auf 4.1.1. Was 4.1 bringt und was zu tun ist, steht unter
[4.1.0](https://github.com/apollo29/wrkflw/blob/v4.1.1/CHANGELOG.md#410--2026-12-23), Schritt für Schritt und mit Rückweg im
[Leitfaden 4.0 → 4.1](https://github.com/apollo29/wrkflw/blob/v4.1.1/docs/migration-v4.1.md).

**Von 4.1.0 her:** Engine und Client aktualisieren, in Laravel dazu `php artisan vendor:publish --tag=wrkflw-assets --force`, falls das
nicht von selbst läuft. Eine Migration braucht es nicht.

### Behoben

- **Versionsangaben:** `Version::ENGINE`, `CLIENT_VERSION` und die OpenAPI-Beschreibung nannten in 4.1.0 noch 4.0.1. Betroffen ist nur,
  wer sie selbst anzeigt oder vergleicht; Engine und Client taten es nicht.
- **Gelöschte Freigabe im Editor (#116):** Hatte sie nur noch den Weg nach einer Ablehnung, führte der Schritt davor danach alle in die
  Absage. Jetzt bleibt sein Weg offen. **Wer mit 4.1.0 eine solche Freigabe gelöscht hat,** prüft den Ablauf in der Vorschau.
- **Schritt löschen:** Der Editor nennt, wo dadurch ein Weg oder der Weg nach einer Ablehnung fehlt und womit der Ablauf neu beginnt.
- **Leitfaden zur Verschlüsselung:** Ohne Laravel braucht auch `DatabaseTaskRepository` den Verschlüsseler. **Wer nach dem Leitfaden von
  4.1.0 eingerichtet hat,** ergänzt ihn; sonst liegen Kommentare an Aufgaben lesbar in der Datenbank
  ([`docs/betrieb.md`](https://github.com/apollo29/wrkflw/blob/v4.1.1/docs/betrieb.md#inhalte-verschlüsseln)).

### Installieren und zurück

- `composer require apollo29/workflow-engine:^4.1.1`, mit Angular dazu `npm install @apollo29/workflow-client@^4.1.1`. Beide npm-Pakete
  kommen aus GitHub Packages (Token mit `read:packages`); die Dateien hängen auch am Release `client-v4.1.1`.
- Zurück auf 4.0.1 geht ohne Eingriff in die Datenbank, solange die Verschlüsselung nie eingeschaltet war. Was sonst zu
  beachten ist: [Leitfaden](https://github.com/apollo29/wrkflw/blob/v4.1.1/docs/migration-v4.1.md#zurück-auf-401).

## [4.1.0] – 2026-12-23

**Bitte direkt 4.1.1 nehmen:** 4.1.0 hat alle Funktionen, nennt sich im Code aber noch 4.0.1.

Der Editor kann mehr und zeigt nur, was die Host-App erlaubt: Aufgaben, Datum, Zahl und Auswahl, Entwürfe neben der aktiven
Version. Dazu kommt, was Datenschutz und Betrieb brauchen: Inhalte verschlüsseln, löschen und umhängen, fehlgeschlagene Durchläufe
fortsetzen.

**Rückwärtskompatibel; Neues bleibt aus, bis es jemand nutzt.** Einzige Ausnahme: Felder mit `type` `date`, `number` oder
`select`, die jemand von Hand geschrieben hat, prüft neu der Server (Punkt 7). Schritt für Schritt und mit Rückweg:
[Leitfaden 4.0 → 4.1](https://github.com/apollo29/wrkflw/blob/v4.1.1/docs/migration-v4.1.md).

### Was zu tun ist

1. **Alle:** Aktualisieren und `bin/migrate.php` ausführen (in Laravel `php artisan migrate`). Abläufe, die bisher ein
   neuerer Entwurf ausgeschaltet hat, bleiben aus, auch vor der Migration; sie macht den Zustand sichtbar.
2. **Danach die ausgeschalteten Abläufe ansehen:** Sie stehen neu auf «Inaktiv» statt «Entwurf», der Inhalt bleibt.
   - **Finden:** je Ablauf ein Eintrag `workflow.draft_switched_off` mit `definitionId` und `version` im Log (Laravel:
     Kanal `log.channel`; `bin/migrate.php`: in der Ausgabe), in der Übersicht mit dem Filter «Inaktiv» oder vor dem
     Update mit der Abfrage im Leitfaden.
   - **Einschalten:** im Editor öffnen, prüfen und als «Aktiv» speichern.
   - Die Migration darf mehrmals laufen; Entwürfe, die seit 4.1 entstanden sind, bleiben unberührt.
3. **Wer `wf_definition` selbst abfragt:** `active` = 1 bezeichnet nicht mehr die neueste Version, sondern jene, die
   über Starts bestimmt. Startbar ist die Version mit `active = 1 AND status = 'active'`. Gelöschte Abläufe erkennt man
   an der neuen Spalte `deleted_at`; wer nichts löscht, merkt davon nichts.
4. **Wer verknüpfte Abläufe einsetzt:** Eltern-Abläufe, die auf einen schon beendeten Unter-Ablauf warten, gehen mit dem ersten
   Hintergrundlauf nach dem Update weiter und können dabei Mails verschicken. Wer sie vorher ansehen will, findet die Abfrage
   in [`docs/betrieb.md`](https://github.com/apollo29/wrkflw/blob/v4.1.1/docs/betrieb.md#verlorene-rückgaben-von-unter-abläufen).
5. **Wer einen eigenen Guard oder eigene Regeln je Route hat:** `POST /instances/{id}/resume` einordnen, wie den Abbruch. Dazu kommen
   `GET /tasks`, `GET /instances/{id}/tasks` und `POST /tasks/{id}/complete`, sobald Aufgaben eingerichtet sind (in Laravel immer),
   für den Editor `POST /workflows/{def}/discard-draft`, `DELETE /workflows/{def}` und `GET /roles`.
6. **Laravel: zuerst migrieren, dann den neuen Code ausliefern** oder den Wartungsmodus nutzen. Ohne die Tabelle `wf_task` scheitern
   die Übersicht mit wartenden Durchläufen, Abbrechen und `wrkflw:forget`.
7. **Wer Felder mit `type` `date`, `number` oder `select` von Hand geschrieben hat** (der Editor bot sie nicht an): Der Server
   prüft sie neu, und Zahlen stehen als Zahl im Kontext. Abfrage zum Finden und was anzupassen ist, etwa bei
   Telefon- und Kundennummern mit führender Null (Typ `text`):
   [`docs/migration-v4.md`](https://github.com/apollo29/wrkflw/blob/v4.1.1/docs/migration-v4.md#datum-zahl-und-auswahl-ab-41-106).

### Neu

- **Der Editor zeigt nur, was die Host-App erlaubt (#109, ADR 28):** Karten und Schritt-Arten ohne registrierte Aktion
  erscheinen nicht; Vorhandenes bleibt lesbar, mit Hinweis. Eingebaute Aktionen schaltet `ActionRegistry::remove()` ab, in
  Laravel `disabled_actions`. Einstellungen eigener Aktionen kennen `select` mit Wert und Beschriftung. Mit
  `RoleCatalogInterface` (Laravel `roles`) ist die Rolle einer Freigabe eine Auswahl; REST: `GET /roles`.
- **Nur Entwürfe, nur ansehen (#109):** `draftsOnly` (Laravel `editor.drafts_only`) nimmt am Server nur Entwürfe an, und das Feld
  «Status» fehlt. `readonly` zeigt auch die neueste Version schreibgeschützt. Leitfaden:
  [`docs/editor-vorgaben.md`](https://github.com/apollo29/wrkflw/blob/v4.1.1/docs/editor-vorgaben.md).
- **Eigener Weg nach einer abgelehnten Freigabe (#116, ADR 29):** ein Übergang mit dem Ereignis `reject`, je Stufe einer, etwa für eine
  Absage. Der Grund steht den Schritten in `rejection` zur Verfügung, und der Durchlauf endet weiterhin als «abgelehnt». Ohne diesen
  Übergang bleibt alles wie bisher. `GET /approvals/{id}` nennt `rejectContinues`, `FormWithApproval` nimmt `afterRejection`; im Editor heisst
  die Angabe «Nach einer Ablehnung». Erst veröffentlichen, wenn alle Prozesse auf 4.1 sind. Leitfaden: [`docs/freigaben.md`](https://github.com/apollo29/wrkflw/blob/v4.1.1/docs/freigaben.md#eigener-weg-nach-einer-ablehnung).
- **Feldarten Datum, Zahl und Auswahl (#106, ADR 27):** im Editor wählbar, die Optionen einer Auswahl mit Wert und
  Beschriftung ohne JSON. Der Server prüft die Werte zusammen mit den Pflichtfeldern, meldet alle Fehler am Feld und
  speichert Ungültiges nicht. Das gilt auch für Startwerte dieser Felder, etwa aus einem öffentlichen Link. Gleich in Web
  Component, Angular und Formular ohne JavaScript; die Freigabe zeigt Datum und Beschriftung lesbar. Vertrag der Schritt-UI 1.1:
  [`docs/schritt-ui.md`](https://github.com/apollo29/wrkflw/blob/v4.1.1/docs/schritt-ui.md).
- **Schritt mit mehreren gleichzeitig offenen Aufgaben (#107, ADR 26):** Schrittart `tasks`, je Aufgabe Titel, Rolle und Frist. Wer die
  Rolle hat, erledigt sie mit freiwilligem Kommentar; nach der letzten geht der Durchlauf weiter. Dazu
  `WorkflowEngine::completeTask()`, `TaskGate`, drei Routen, der Stand «1 von 3» in Übersicht und `current-step` und in Laravel alles
  ohne Einrichten. Die Migration `4.1.0-003-task` legt `wf_task` an. Solche Abläufe erst veröffentlichen, wenn alle Prozesse auf 4.1
  sind; 4.0 kann sie nicht lesen. Im Editor gibt es dafür die Karte «Aufgaben», sobald die Host-App sie eingerichtet hat.
  Leitfaden: [`docs/aufgaben.md`](https://github.com/apollo29/wrkflw/blob/v4.1.1/docs/aufgaben.md).
- **Fehlgeschlagene Durchläufe fortsetzen (#17, ADR 25):** `WorkflowEngine::resume()`, `POST /instances/{id}/resume` und
  «Fortsetzen» in der Übersicht. Die gescheiterte Aktion läuft nochmals, mit frischer Zahl an Versuchen; der Verlauf nennt
  die Person (`resumed`). In Laravel mit eigener Regel `wrkflw.resume`, vorgegeben ist `wrkflw.admin`. Einzelheiten:
  [`docs/betrieb.md`](https://github.com/apollo29/wrkflw/blob/v4.1.1/docs/betrieb.md#fehlgeschlagene-durchläufe-fortsetzen).
- **Nicht lesbare Durchläufe in der Übersicht (#17):** «Inhalt nicht lesbar seit …», bisher nur im Log. REST: `blockedSince` und
  `resumable` in der Liste. Eigene Ablagen brauchen dafür `BlockedInstancesInterface`.
- **Entwurf neben der aktiven Version (#108, ADR 3):** Starts nehmen die aktive Version, auch wenn es einen neueren
  Entwurf gibt, ebenso Trigger, `start_workflow` und veröffentlichte Adressen. Der Editor öffnet den Entwurf und
  nennt die aktive Version; die Übersicht zeigt beide.
- **Entwurf verwerfen (#114):** im Editor mit Rückfrage; danach gilt wieder die Version darunter. Es geht nur, wenn die
  neueste Version ein Entwurf ohne Durchläufe ist und eine andere darunter liegt. Ein ausgeschalteter Ablauf bleibt
  aus. REST-API: `POST /workflows/{def}/discard-draft` und `discardable`; Ereignis `wf-definition-discarded`.
- **Ablauf mit allen Versionen löschen (#115):** in Übersicht und Editor mit Rückfrage, wenn er ausgeschaltet ist, kein
  Durchlauf mehr offen ist und weder ein Trigger noch eine Veröffentlichung noch ein anderer Ablauf auf ihn zeigt; sonst
  nennt die Meldung, was dagegen spricht. Fehlgeschlagene Durchläufe zählen als offen, bis sie jemand fortsetzt oder
  abbricht. Beendete bleiben samt Verlauf lesbar. Der Knopf erscheint erst nach der Migration. Dieselbe ID
  beginnt später mit der nächsten Versionsnummer. Trigger und Starts im Code der Host-App erkennt die Prüfung nicht. REST-API: `DELETE /workflows/{def}?revision=…`, `deletable` und `totalInstances`; PHP:
  `WorkflowRemover`; Ereignis `wf-definition-deleted`. Der Knopf lässt sich ausblenden: `hide-delete` oder `hideDelete`.
- **REST-API:** `activeVersion` bei den Definitionen, `activeInputs` in der Liste.
- **Inhalte verschlüsselt ablegen (#103, ADR 22).** Mit dem freiwilligen Port `ContentCipherInterface` speichert die
  Engine Kontext, Fehlertexte, Verlauf, Kommentare, Protokoll und feste Eingaben veröffentlichter Abläufe
  verschlüsselt. In Laravel genügt `WF_ENCRYPT=true` (`storage.encrypt`); verwendet wird der `APP_KEY`. Jeder Inhalt
  ist an seine Stelle gebunden; in einen anderen Durchlauf kopiert, gilt er nicht. Eine eigene
  Migration braucht es dafür nicht. Einschalten verschlüsselt nichts nachträglich: Alte, beendete Durchläufe und alte
  Verlaufszeilen bleiben im Klartext. Vor dem Einschalten [`docs/betrieb.md`](https://github.com/apollo29/wrkflw/blob/v4.1.1/docs/betrieb.md) lesen, auch zum
  Wechsel des Schlüssels.
- **Alle Inhalte eines Subjekts löschen (#104, ADR 23):** `SubjectEraser::erase()`, in Laravel `wrkflw:erase-subject`, leert alle
  Durchläufe zu einem Subjekt und bricht laufende ab, auch in einer Transaktion der App. Eigene Ablagen brauchen dafür
  `SubjectEraserInterface`, `SubjectInstancesInterface` und `SubjectApprovalsInterface`. Einzelheiten: [`docs/betrieb.md`](https://github.com/apollo29/wrkflw/blob/v4.1.1/docs/betrieb.md).
- **Durchläufe auf ein anderes Subjekt umhängen (#105, ADR 24):** `SubjectMover::move()`, in Laravel `wrkflw:move-subject`,
  etwa wenn die App doppelte Datensätze zusammenführt. Laufende gehen normal weiter. Eigene Ablagen brauchen dafür
  `SubjectMoverInterface`. Einzelheiten: [`docs/betrieb.md`](https://github.com/apollo29/wrkflw/blob/v4.1.1/docs/betrieb.md).

### Geändert

- **Eigener `ApprovalListenerInterface` (#116):** Bei einer Ablehnung mit eigenem Weg ist der Durchlauf in `decided()` noch nicht
  «abgelehnt». Massgebend ist `$approval->state`. Ohne solche Abläufe ändert sich nichts.
- **`cancel()` geht auch bei einem fehlgeschlagenen Durchlauf (#17);** bisher kam 409. Danach ist er «abgebrochen».
- **Neue Enum-Werte (#107):** `StepType::Tasks`, `ValidationCode::TasksInvalid`, `HistoryKind::WaitTasks` und `TaskDone`; im Client
  kennt `StepType` den Wert `tasks`. Ein `match` ohne `default` im Host muss sie kennen.
- **Neue Verlaufsart `HistoryKind::Resumed` (#17):** Ein `match` ohne `default` im Host muss sie kennen.
- **Gelöschte Durchläufe (#104):** Löscht die App eine Zeile in `wf_instance`, legt ein laufender Schritt sie nicht wieder an.
- **Entwurf (#108):** Er überschreibt nur noch einen Entwurf, nie eine aktive oder inaktive Version. «Inaktiv» schaltet
  den Ablauf weiterhin ganz aus.
- **Versionen entfernen:** Die Version, die über Starts bestimmt, bleibt erhalten (`deleteBlockedBy: current`,
  `VersionDeleteBlock::Current`). Ein `match` ohne `default` im Host muss den Fall kennen.
- **Eigene Ablage der Definitionen:** `findDefinition()` ohne Version und `save()` sollen den Regeln am Port
  `DefinitionRepositoryInterface` folgen. Bleibt sie bei jenen von 4.0, gilt für sie das bisherige Verhalten.
  «Entwurf verwerfen» bietet sie an, wenn sie `DraftDiscardInterface` umsetzt, «Workflow löschen» mit
  `DefinitionDeleteInterface`.
- Datenbankfehler werden ohne Meldungstext des Treibers protokolliert: In Log und Verlauf stehen Klasse, SQLSTATE und
  Fehlernummer (`DatabaseFailure`, weiterhin eine `PDOException`).

### Behoben

- **Sehr kleine Zahlen** stehen in Mails und Vorlagen ausgeschrieben (`0.00001`), nicht als `1.0E-5` (#106).
- **Start und gleichzeitiges Speichern (#113):** Ein Durchlauf begann im selben Moment manchmal auf einer eben
  überschriebenen oder ausgeschalteten Version. Beides wirkt jetzt nacheinander (`DefinitionLockInterface`, freiwillig für
  eigene Ablagen). Bleibt eine Transaktion der Host-App nach `prepareStart()` offen, wartet das Speichern dieses
  Ablaufs auf ihr Ende.
- **Eltern-Abläufe warten nicht mehr für immer (#17),** wenn der Prozess zwischen dem Ende des Unter-Ablaufs und der Rückgabe
  abbrach: Der Hintergrundlauf holt sie genau einmal nach. Eigene Ablagen brauchen dafür `WaitingParentsInterface`.
- **Unter-Abläufe:** Bricht der Lauf ab, nachdem der Eltern-Ablauf das Ergebnis übernommen hat, startet er keinen zweiten
  Unter-Ablauf mehr.
- **Hintergrundlauf:** Lässt sich ein Fehler nicht in den Verlauf schreiben, bricht der Lauf nicht mehr ab. Es steht als
  `workflow.history_failed` im Log, und die übrigen Durchläufe gehen weiter.

### Bekannte Grenzen

- Ein Durchlauf, dessen Inhalt sich nicht entschlüsseln lässt, kann weder fortgesetzt noch abgebrochen werden (#124). Mit dem
  richtigen Schlüssel geht er weiter; den Schlüssel darum getrennt von der Datenbank sichern.
- Unverändert gegenüber 4.0: «Zurück» des Browsers im Angular-Client (#72) und die Prüfung eingereichter Dateien durch die
  Host-App (#74).

## [4.0.1] – 2026-12-22

### Geändert

- **Bestätigungscode:** Ein Fehler beim Versand steht neu im Log (`workflow.otp_mail_failed`) statt im Verlauf; das Log
  überwachen. In Laravel ist es der Kanal `log.channel`; sonst `OtpRequestAction` einen
  `logger` mitgeben, ohne ihn geht der Eintrag ins Fehlerprotokoll von PHP.

### Behoben

- **`otp_request` (ADR 13):** Fehler beim Versand behandelt die Engine einheitlich; Hosts mit diesem Schritt sollen bald aktualisieren.
- **Release:** Ein Client-Patch auf 4.x übernimmt auf npm `latest` nicht mehr, sobald es eine höhere Hauptversion gibt; er
  bekommt `latest-4`.

## [4.0.0] – 2026-12-22

Die Engine läuft jetzt in jeder PHP-App, nicht nur mit Slim: Laravel 13 meldet sie selbst an, die Oberfläche
gibt es als Web Components ohne Framework, und Abläufe kennen Freigaben. Slim und Angular werden weiter
unterstützt.

**Von 3.x her sind Anpassungen nötig.** Schritt für Schritt und mit Rückweg:
[Migrationsleitfaden](https://github.com/apollo29/wrkflw/blob/v4.0.0/docs/migration-v4.md).

### Was zu tun ist

1. **Alle:** Datenbank sichern, Engine und Client zusammen aktualisieren, `bin/migrate.php` ausführen (in Laravel
   `php artisan migrate`). Von 3.7.0 her kommt eine Tabelle dazu, bestehende ändern sich nicht.
2. **Slim-Apps:** Slim im selben Aufruf nennen, sonst entfernt Composer es:
   `composer require apollo29/workflow-engine:^4.0 slim/slim:^4.14 slim/psr7:^1.7`
3. **REST-API ohne Guard:** Prüfen, wer Admin-Recht hat. Alle anderen bekommen auf Verwaltungs-Routen neu 403.
4. **Eigene Clients der REST-API:** JSON mit `Content-Type: application/json` und den richtigen Typen schicken.
5. **Eigener Code:** neue Enum-Fälle ergänzen, eigene Ablagen für Vorlagen und Definitionen erweitern.
6. **Eigene Links in E-Mails:** Vorlagen auf App-Links wie `msteams:` oder `webcal:` prüfen; sie werden zu `#`. Abfrage:
   Leitfaden, Kapitel 6.
7. **Angular-Apps:** eigenes CSS und eigene Tests anpassen, die in das Innere der Seiten greifen.

Der übrige PHP-Code aus 3.x läuft weiter; veraltete Namen bleiben bis 5.0.

### Was bricht

**Installation**

- **Slim kommt nicht mehr mit (#42, ADR 16).** `slim/slim` und `slim/psr7` stehen unter `suggest`, mit Untergrenzen
  4.14 und 1.7. Leitfaden, Kapitel 1.
- **Neue Abhängigkeit `illuminate/database` 12 oder 13 (#43, ADR 17),** ohne `laravel/framework`. Sie verlangt die
  PHP-Erweiterungen `ctype`, `filter` und `mbstring`.
- **Laravel erst ab 13 (#46).** Laravel 12 lehnt Composer ab. In Laravel meldet sich die Integration selbst an
  und trägt Migrationen, Scheduler und Routen ein; wer die Engine schon selbst verdrahtet hat, liest zuerst
  [`docs/laravel.md`](https://github.com/apollo29/wrkflw/blob/v4.0.0/docs/laravel.md).
- **Composer-Paket ohne `backend/demo/`:** Die Demo steht nur noch im Repository.
- **Untergrenzen:** PHP 8.4, Symfony 7.4 oder 8, MariaDB 10.6 und Angular 22.2 bleiben. MySQL neu ab 8.4.

**REST-API**

- **Verwaltung nur mit Admin-Recht (#83, ADR 11).** Ohne Guard der Host-App bekommen Personen ohne Admin-Recht 403,
  ausser bei Start, einzelnem Durchlauf, Seitenvorlage und Freigaben (`Routes::WITHOUT_ADMIN`). Bisher durfte jede
  angemeldete Person Abläufe und Vorlagen ändern und fremde Durchläufe abbrechen. Auch den Verlauf sehen ohne
  Guard nur Admins. Mit Guard entscheidet weiterhin er. `ApiFactory::create()` nimmt neu auch einen Guard.
- **Unlesbare Anfragen ergeben 422 (#88).** Das gilt für einen Body, der kein JSON-Objekt ist, für HTML-Formulare und für
  bekannte Felder mit falschem Typ, etwa `subjectId: 5` statt `"5"`. Bisher galten sie still als leer oder fehlend.
- **`context` beim Start (#50):** Schlüssel mit `__` entfernt die API; sie gehören der Engine.

**PHP**

- **Neue Enum-Fälle (#50):** `InstanceStatus::Rejected`, `StepType::Approval`, `ValidationCode::ApprovalInvalid` und drei
  in `HistoryKind`. Ein `match` ohne `default` muss sie kennen.
- **Eigene Ablagen (#45):** `TemplateRepositoryInterface` verlangt `createTemplate()` und `replaceTemplate()`,
  `DefinitionRepositoryInterface` verlangt `saveIf()`. Leitfaden, Kapitel 6.
- **Überlappende Einreichungen (#50):** `handleEvent()` wirft `InvalidStateException` (API: 409), wenn der Durchlauf
  unterdessen weitergegangen ist, statt ihn zurückzusetzen.
- **Entfallen (#42):** Controller, `AccessMiddleware`, `RequireAdminMiddleware`, `RouteGuardMiddleware` und die
  Lesehilfen von `JsonIo` in `WorkflowEngine\Http`, dazu das Request-Attribut `wf.access`. `ConflictException` und
  `RequestValidationException` liegen neu in `WorkflowEngine\Api`.
- **Entfallen (#43):** `backend/schema.sql` und `backend/migrations/*.sql`. `SchemaMigrator` ignoriert die
  Pfade aus 3.x; `migrate()` und `appliedMigrations()` nennen die Migrationen ohne `.sql`.
- **`Version::API` ist 4.** `isCompatibleEngine()` im Client nimmt nur noch eine Engine 4.x an.

**Definitionen**

- **`options` an Feldern hat eine feste Bedeutung (#45):** Beschriftungen zu Werten. Ein einfacher Text in einer Liste
  gehört zum Wert seiner Position; aus `["Rot", "Blau"]` wird `[{"value": "Rot"}, {"value": "Blau"}]`.
  Leitfaden, Kapitel 5.

**E-Mails**

- **Nur noch erlaubte Adressen (#97):** Beim Versand ersetzt die Engine Adressen mit `javascript:` und anderen
  nicht erlaubten Schemas durch `#`, auch in bestehenden Vorlagen und aus Platzhaltern. Erlaubt sind unter anderem
  `https:`, `http:`, `mailto:` und `tel:`. Ein vollständiger HTML-Filter ist das nicht. Liste und Grenzen: Leitfaden, Kapitel 6.

**Angular-Client**

- **Alle Seiten zeigen Web Components (#45, #76, ADR 19).** Selektoren, Eingaben, Ausgaben, Routen und Adressen bleiben.
  Der Inhalt steht im Shadow DOM: Eigenes CSS wirkt nur noch über `--wfb-*` und `::part`, `data-testid` darin entfällt.
  Mit Trusted Types braucht es zusätzliche Policies. Leitfaden, Kapitel 7.
- **Seitenvorlagen im Runner** bereinigt DOMPurify mit engerer Liste; `class`, `video`, `audio` und `picture` entfallen.
- **Runner:** `refresh()` nimmt keine ID mehr, `upload()` entfällt.
- **Neue Texte:** Eigene vollständige Kataloge (`WfMessages`) brauchen 92 neue Schlüssel. Liste: Leitfaden, Kapitel 7.
- **Entfallene Exporte:** `PLACEHOLDER_NAME`, `TEMPLATE_ID_PATTERN`, `editorContent`, `safeHref`, `safeImageSrc`. Wer
  mit den letzten beiden Adressen prüft, braucht eine eigene Prüfung. Ersatz je Export: Leitfaden, Kapitel 7.
- **Erweiterte Typen:** `InstanceStatus` kennt `'rejected'`, `StepType` kennt `'approval'`.

### Neu

**Freigaben (#50, #45, ADR 18)** – [Anleitung](https://github.com/apollo29/wrkflw/blob/v4.0.0/docs/freigaben.md)

- Schrittart `approval` mit Rolle und Frist, in bis zu zwei Stufen. Wer eingereicht oder eine andere Stufe
  entschieden hat, darf nicht freigeben (Vier-Augen-Prinzip). Ablehnen beendet den Durchlauf mit dem Status `rejected`.
- `WorkflowEngine::approve()` und `reject()`, Routen unter `/approvals`, `FormWithApproval` als Muster,
  `ApprovalListenerInterface` für Mails. Rollen liefert die Host-App (`ApproverResolverInterface`).
- Oberflächen: `<wf-approvals>` und `<wf-approval>`, in Angular `workflowApprovalRoutes`.
- Werte von Feldern mit `sensitive: true` gibt die API nur noch im offenen Formular aus, das sie abfragt.

**Laravel 13 (#46, ADR 20)** – [Anleitung](https://github.com/apollo29/wrkflw/blob/v4.0.0/docs/laravel.md)

- Ablage auf der Verbindung der App, Migrationen, `wrkflw:run` im Scheduler, Mails über die Queue, Zugangsdaten mit dem
  `APP_KEY`. `start()` in einer offenen Transaktion läuft erst nach dem Commit.
- REST-API unter `/wrkflw/api` mit den Gates `wrkflw.admin`, `wrkflw.start`, `wrkflw.view` und `wrkflw.continue`. Ohne
  Regel sind Verwaltung und Start gesperrt, und einen Durchlauf sieht nur, wer ihn gestartet hat.
- Blade-Komponenten für alle Elemente, ohne Node-Build; Formulare ohne JavaScript im Layout der App. Eine
  Beispiel-App liegt in `laravel/example`.

**Oberfläche ohne Framework (#45, #76, ADR 19)**

- Neues Paket `@apollo29/workflow-elements`: Runner, Freigaben, Übersicht, Editor, Vorlagen, Instanzen,
  Veröffentlichungen, Datenquellen und Navigation als Web Components. Auf npm und als fertige ESM-Bundles am
  Release, mit SHA-256; läuft mit Turbo und strenger Content-Security-Policy.
- Formulare ganz ohne JavaScript: `WorkflowEngine\Form\StepForms`
  ([Anleitung](https://github.com/apollo29/wrkflw/blob/v4.0.0/docs/formulare-ohne-javascript.md)).
- Vertrag für eigene Oberflächen: `docs/schema/step-ui.v1.json` und `docs/schritt-ui.md`.

**Editor und Verwaltung**

- Der Editor bearbeitet Freigaben und heikle Felder und zeigt `options`. Felder und Übergänge lassen sich mit der
  Tastatur umordnen.
- Haben zwei Personen denselben Workflow oder dieselbe Vorlage offen, fragt die Oberfläche vor dem Ersetzen. Die API
  nimmt dafür freiwillig `create` und `revision` (409 `exists` und `stale`).

**Engine und API**

- Die REST-API ist framework-frei (`WorkflowEngine\Api\WorkflowApi`, #42); andere Hosts binden sie über eigene
  Routen ein.
- Ablage über den Query-Builder (`Database*`, #43), auch auf SQLite; Tabellen-Präfix einstellbar (#44).
- Start in zwei Teilen, `prepareStart()` und `continueStart()`, für Hosts mit eigener Transaktion (#46).
- `WorkflowInstance::startedBy()` nennt, wer gestartet hat (#46).
- Gelöschte Personen entfernen: `ActorEraser::forget()`, in Laravel `wrkflw:forget` (#46, ADR 21).
- «Zurück» nimmt einen Idempotenz-Schlüssel; ein Doppelklick geht nur einen Schritt zurück (#45).

### Behoben

- **Gefährliche Adressen in E-Mails (#97):** Ein Link mit `javascript:` geht nicht mehr hinaus, und der HTML-Editor
  speichert ihn auch im Quelltext-Modus nicht mehr. Ersetzt die Engine etwas, warnt sie im Log
  (`workflow.email_address_replaced`), und bei `send_email` nennt es der Verlauf.
- **Abbruch (#62):** Meldet er Erfolg, gilt er. In 3.x lief ein Ablauf weiter, wenn gleichzeitig sein Unter-Ablauf endete
  oder eine Aktion lief.
- **Unter-Ablauf (#66):** Endet er sehr früh, bleibt der Eltern-Ablauf nicht mehr stehen. Durchläufe, die schon in
  3.x stehen geblieben sind, setzt 4.0 nicht fort; Abfrage dazu unter 3.7.0.
- **Hintergrundlauf (#43):** Ein Deadlock zwischen parallelen Läufen bricht den Lauf nicht mehr ab.
- **Editor (#45):** `until` an Timern, `ui` an Hintergrundschritten und Angaben, die der Editor nicht kennt, gehen beim
  Speichern nicht mehr verloren.
- **Zu lange Angaben (#45):** ID, Name oder Betreff ergeben 422 am Feld statt 500.
- **`bin/migrate.php` und `bin/rotate-secret-key.php` (#44)** laufen auch aus `vendor/`. Eine abgebrochene
  Erstinstallation vervollständigt der nächste Lauf.
- **`api/index.php` (#46):** Scheitert die Bootstrap-Datei oder gibt sie etwas aus, bleibt die Antwort sauberes JSON mit dem
  richtigen Statuscode, ohne Pfade und Aufrufliste.
- **Datenquellen (#76):** Ein neues Feld, dessen Name mit dem ID-Feld beginnt, verschiebt dieses nicht mehr.
- **HTML-Editor (#45):** Die Ausrichtung bleibt auch unter strenger Content-Security-Policy erhalten.
- **Vorlagen (#45):** Lädt die Verwendung nicht, steht das da, statt «von keinem Workflow verwendet».
- **Barrierefreiheit (#45):** Kontrast mindestens 4,5:1 in beiden Themen, das Feld des HTML-Editors hat einen Namen.

### Veraltet

Bleibt bis 5.0:

- `WorkflowEngine\Http\{Access,ApiServices,DataSources,Publications}` → `WorkflowEngine\Api\…`;
  `WorkflowEngine\Contracts\AccessResolverInterface` → `WorkflowEngine\Http\AccessResolverInterface`.
- `WorkflowEngine\Persistence\Pdo*` → `Database*`.
- Angular: `EditorStore` und `WfHtmlEditor`. `EditorStore` schützt nicht vor fremden Änderungen.

### Bekannte Grenzen

- Wem ein Durchlauf gehört, prüft in Slim und eigenen Adaptern die Host-App: Wer eine ID kennt, kann ihn sonst
  lesen und absenden. In Laravel erledigt das die Integration.
- Eine Aktion kann nach einem Absturz zweimal laufen. Mails und API-Aufrufe wiederholbar machen (Leitfaden, Kapitel 4).
- Bricht man im Angular-Client die Rückfrage zu offenen Änderungen ab, überspringt der nächste Schritt «Zurück» des
  Browsers eine Seite (#72).
- Bei Datei-Feldern prüft die Engine nur, dass etwas angegeben ist. Ob es die Datei gibt und ob sie der Person gehört,
  muss die Host-App prüfen (#74).
- Weitere Feldtypen (#25), Auswertungen über alle Durchläufe (#26) und Schreibrechte je Zeile (#29) sind nicht enthalten.

### Installieren und zurück

- Beide npm-Pakete kommen aus GitHub Packages; dafür braucht es ein Token mit `read:packages`. Die Dateien hängen auch
  am Release `client-v4.0.0`.
- Von 3.7.0 her ist der Weg zurück ohne Sicherung möglich, solange keine Freigaben benutzt wurden; sonst mit der
  Sicherung. Prüfung und Befehle: Leitfaden, «Zurück auf 3.7».

## [3.7.0] – 2026-12-22

Zwei Sicherheitskorrekturen, Symfony 8 / Laravel 13 (#41) und Migrationen unter MySQL 8.
Keine Änderung an Ports oder an der Form der HTTP-API.

### Sicherheit

Beide Fehler stecken in allen Versionen von 3.0.0 bis 3.6.0. **Engine und Client aktualisieren**,
jede Korrektur steckt nur in einem der beiden Pakete.

- **Client, HTML-Editor, Baustein «Button» (#63):** Eine gespeicherte oder eingefügte Adresse mit
  `javascript:` lief beim Klick im Editor in der Seite der Host-App, wenn deren
  Content-Security-Policy es zuliess oder keine da war. Solche Adressen werden jetzt zu `#`.
  Erlaubt sind `http:`, `https:`, `mailto:`, `tel:`, `sms:`, relative Adressen und Platzhalter.
  - **Betroffen:** Host-Apps mit dem HTML-Editor des Clients, also für Vorlagen **oder** für den
    E-Mail-Inhalt direkt im Schritt (Workflow-Editor, «Inhalt (HTML)»), wenn mehrere Personen die
    Inhalte bearbeiten oder fremdes HTML übernehmen.
  - **Vor dem Update prüfen:** Auch `ftp:`, `callto:`, `webcal:` und `host:port` ohne `https://`
    werden in Buttons zu `#`, sobald der Inhalt (Vorlage oder Schritt) im Editor geändert und
    gespeichert wird. Das Update selbst ändert nichts Gespeichertes. Diese beiden Abfragen listen
    alle Vorlagen und alle Workflow-Versionen mit einem Button; laufende Durchläufe bleiben auf
    ihrer Version, darum zählen auch alte:

    ```sql
    SELECT id, name, LOWER(body) LIKE '%javascript:%' AS klartext
      FROM wf_template WHERE LOWER(body) LIKE '%data-email-button%';

    SELECT id, version, name, LOWER(definition) LIKE '%javascript:%' AS klartext
      FROM wf_definition WHERE LOWER(definition) LIKE '%data-email-button%';
    ```

  - **Grenze:** Bei jedem Treffer die Adresse (`href`) des Buttons ansehen. `klartext = 1` ist
    verdächtig, `klartext = 0` heisst **nicht** unbedenklich: `javascript&#58;…`,
    `javascript&colon;…` oder ein Tabulator im Wort laufen im Browser genauso, enthalten aber
    nicht die Zeichenfolge `javascript:`. Liegen Vorlagen oder Definitionen in einer eigenen Ablage
    der Host-App, dort ebenso nach `data-email-button` suchen.
- **`api/index.php`, Zugriff (#75):** War der Resolver aus der Bootstrap-Datei ungültig (etwa ein
  Klassenname oder `null`), galt still `WF_API_KEY` oder `WF_API_OPEN`; mit `WF_API_OPEN=1` war
  die API ohne Anmeldung offen. Jetzt antwortet jede Anfrage mit 500 `configuration`.
  - **Betroffen:** nur Host-Apps, die `backend/api/index.php` als Einstieg nutzen und dort ein
    Array zurückgeben. Wer `ApiFactory::create()` oder `mount()` selbst aufruft, ist nicht betroffen.
  - **Vor dem Update prüfen:** Gibt die Bootstrap-Datei ein Array zurück, muss es genau
    `[ApiServices, AccessResolver]` sein. Wer `[$services]` oder `[$services, null]` zurückgibt
    und sich auf den Rückfall verlässt, gibt künftig nur `$services` zurück.

### Neu

- **Engine:** `symfony/expression-language` und `symfony/http-client` sind auf
  `^7.4 || ^8.0` geöffnet; die Engine lässt sich damit in Laravel-13-Apps (Symfony 8)
  installieren. Die Sandbox des `SymfonyExpressionEvaluator` (keine eingebauten Funktionen,
  kein `constant()`) ist unverändert und wird jetzt auch durch `check()` abgesichert.

### Behoben

- **Client, HTML-Editor:** Ein Button bleibt beim nächsten Öffnen ein Button statt eines
  einfachen Links, der Baustein «2 Spalten» bleibt zweispaltig, statt zur Tabelle mit Rahmen zu
  werden. Bereits umgewandelte Vorlagen stellt das nicht wieder her.
- **Migrationen laufen auch unter MySQL 8.** `001_wf_template_type.sql`,
  `002_wf_definition_status.sql` und `3.0.0-001-v3.sql` nutzten `ADD COLUMN IF NOT EXISTS`
  bzw. `ADD INDEX IF NOT EXISTS`, das nur MariaDB kennt (MySQL 8.4: SQLSTATE 42000/1064). Die
  SQL-Dateien enthalten nun einfaches `ADD COLUMN`/`ADD INDEX`; der `SchemaMigrator` prüft
  vorher über `information_schema`, ob Spalte bzw. Index schon da ist, und überspringt die
  Anweisung dann. **Wer die SQL-Dateien von Hand einspielt**, muss vorhandene Spalten und
  Indizes selbst auslassen; `php bin/migrate.php` erledigt das.

Von 3.6.0 her ist keine Migration nötig.

### Intern

- CI: Matrix PHP 8.4/8.5 × Symfony 7.4/8 gegen MariaDB, dazu MySQL 8.4, Installationstest mit
  Laravel 13, sparsamere Läufe (#49, `docs/branch-protection.md`, `tools/check-local.sh`).

### Bekannte Fehler in 3.x

Behoben werden sie mit 4.0 (noch nicht veröffentlicht), nicht in 3.x. Zu #62 und #66: 3.x sperrt
einen Durchlauf nicht, während er bearbeitet wird.

- **Verlorener Abbruch (#62):** `cancel()` meldet Erfolg, der Ablauf läuft aber weiter, wenn
  gleichzeitig sein Unter-Ablauf endet oder abgebrochen wird oder gerade eine Aktion läuft.
  Folgende automatische Schritte laufen dann samt Aktionen (etwa Mails) ab.
  - **Vorbeugen:** Nur den obersten Eltern-Ablauf abbrechen (der Unter-Ablauf wird mit
    abgebrochen), nie beide gleichzeitig, und möglichst erst, wenn keine Aktion und kein
    Ereignis in Arbeit ist. Das verkleinert das Risiko, schliesst es aber nicht aus.
  - **Erkennen:** Abgebrochene Durchläufe, die trotzdem einen anderen Status haben:

    ```sql
    SELECT DISTINCT i.id, i.status FROM wf_instance i
      JOIN wf_history h ON h.instance_id = i.id AND h.kind = 'cancelled'
     WHERE i.status <> 'cancelled';
    ```

  - **Danach:** Läuft oder wartet der Durchlauf noch, nochmals abbrechen. Ist er `completed` oder
    `failed`, geht das nicht mehr; dann die ausgelösten Aktionen von Hand prüfen.
- **Unter-Ablauf endet sehr früh (#66):** Beendet ihn ein zweiter Prozess, bevor der
  Eltern-Ablauf auf ihn wartet, wartet dieser dauerhaft.
  - **Erkennen** (ein Treffer, der nach einer Minute noch da ist):

    ```sql
    SELECT p.id AS eltern_id, c.id AS kind_id, c.status FROM wf_instance p
      JOIN wf_instance c ON c.id = JSON_UNQUOTE(JSON_EXTRACT(p.context, '$.__awaitWorkflow'))
     WHERE p.status = 'waiting_event' AND c.status IN ('completed', 'failed', 'cancelled');
    ```

  - **Umgehung:** Den Eltern-Ablauf abbrechen und neu starten. Das Ergebnis des Unter-Ablaufs
    geht dabei nicht automatisch an den neuen Durchlauf, und frühere Aktionen laufen erneut.
    **Ist der wartende Eltern-Ablauf selbst ein Unter-Ablauf,** den obersten Ablauf abbrechen: Wird
    nur der mittlere abgebrochen, läuft der darüber mit «abgebrochen» weiter, samt Aktionen.
- **Parallele Hintergrundläufe (#43):** Sie können sich beim Belegen gegenseitig in einen Deadlock
  bringen; ein Lauf bricht dann mit einer Ausnahme ab. Belegt wird nichts doppelt, der nächste
  Lauf holt die fälligen Durchläufe nach.

### Installieren und zurück

- Der Client kommt aus GitHub Packages; auch zum Abfragen (`npm view`, `npm install`) braucht es
  ein Token mit `read:packages`.
- Zurück auf 3.6.0 ist ohne Datenbank-Änderung möglich, öffnet aber beide Sicherheitslücken
  wieder. **Laravel-13-Apps können nicht zurück**: 3.6.0 verlangt Symfony `^7.4`.

## [3.6.0] – 2026-12-04

Pflichtfelder an interaktiven Schritten (ADR 15).

### Neu

- **Engine:** Ein Feld in `ui.fields` mit `required: true` muss beim Ereignis gefüllt sein,
  eine Checkbox (`boolean`) angehakt (`=== true`), ein Datei-Feld im Kontext belegt. Sonst
  bleibt der Schritt stehen, und die Engine wirft `InputRejectedException` mit Feld →
  Meldung («Bitte bestätigen.», «Bitte eine Datei hochladen.», «Bitte ausfüllen.»). Die
  API antwortet wie bei ADR 13 mit 422 `input_rejected`. Geprüft wird vor einer Aktion des
  Schritts; im Verlauf steht ein Eintrag `event` mit `rejected`.
- **Engine:** `skipRequired: true` am Übergang nimmt ein Ereignis von der Prüfung aus
  (etwa «Abbrechen»). Ohne Ereignis ist es ein Fehler in der Definition.
- **Client, Editor:** Schalter «Pflichtfeld» je Feld; an den Knöpfen «ohne Pflichtprüfung»,
  sobald der Schritt ein Pflichtfeld hat.
- **Client, Runner:** Pflichtfelder tragen ein `*`; die Meldung erscheint auch an Checkbox
  und Datei-Feld.
- **Editor: Freigabe heikler Felder je Schritt** (aus der Coach-Admin übernommen). Ein
  Eingabe-Schritt (und ein sichtbarer Hintergrundschritt) trägt im Feld «Heikle Felder
  freigeben» die Kontext-Schlüssel, die er auf der öffentlichen Seite zeigen darf
  (`ui.showSensitive`). Welche Felder heikel sind, entscheidet die Host-App. Leer bleibt der
  Schlüssel aus der Definition heraus.

### Behoben

- **Editor: `ui.showSensitive` ging beim Speichern verloren.** `toDefinition` baut das `ui`
  eines Eingabe-Schritts neu auf und kannte den Schlüssel nicht.
- **E2E:** Abnahme 9.15-14 las die Aktionsliste, bevor der Schritt gewechselt hatte, und
  scheiterte gelegentlich.

Keine Änderung an Ports oder an der Form der HTTP-API. Host-Apps mit eigener Oberfläche
sollten die Meldung auch an Checkbox und Datei-Feld zeigen.

## [3.5.1] – 2026-12-04

### Behoben

- **Demo-Backend** (`backend/demo/services.php`): Der Schritt «API-Aufruf» (`api_call`,
  `ApiCallStepRule`), der Endpunkt-Speicher (`DataSourceAdmin`, `DataSources`) und die
  Verwaltung der Veröffentlichungen waren nicht verdrahtet. Mit der Konfiguration «echt»
  fehlten deshalb der Bereich «Endpunkte», der Reiter «Veröffentlichungen» und die Aktion
  im Editor. Basis-Adresse der Veröffentlichungen über `WF_DEMO_PUBLIC_URL`.
- **Seed** leert auch `wf_rest_endpoint` und `wf_publication`.
- **E2E (echtes Backend):** neuer Test für Fähigkeiten, Aktion `api_call`, Endpunkt anlegen
  und Reiter «Veröffentlichungen».

Keine Änderung an Engine, Ports oder HTTP-API; die Host-App muss nichts tun.

## [3.5.0] – 2026-12-04

Veröffentlichungen (öffentliche Start-Adressen) und eine Bremse für Bestätigungscodes je
Anfragendem. Beides entstand in der Coach-Admin (apollo29/wrkflw#36) und kommt hier ohne
deren Historie nach `v3`.

### Neu: Veröffentlichungen

- Öffentliche Adressen, über die Unbekannte einen Workflow starten, etwa
  `https://…/w/anmeldung`.
- **Engine:** Tabelle `wf_publication` (Migration `3.3.0-002-publication.sql`, auch in
  `schema.sql`), neuer Port `PublicationRepositoryInterface` mit
  `PdoPublicationRepository`, Regeln in `PublicationAdmin` (Name als Teil der Adresse,
  Pflichtangaben fest belegt oder aus der Adresse erlaubt) und `PublicationStarter` für die
  Host-App. Über `$protectedInputs` (an beiden) nennt die Host-App Angaben, die sie als
  Kennung liest; sie dürfen einen festen Wert haben, aber nie aus der Adresse kommen. Der
  Start lässt sie auch bei älteren Veröffentlichungen weg. Aus der Adresse kommen nur
  erlaubte Angaben, feste Werte gewinnen, der Kontext der Host-App (etwa `link`) über
  beide. Durchläufe tragen das Subjekt `publication`, jeder Start erhöht einen Zähler.
- **API, nur Admin:** `GET`/`POST /publications`, `GET`/`PUT`/`DELETE /publications/{name}`.
  Die Routen gibt es nur, wenn die Host-App `ApiServices::$publications` mit dem Präfix der
  Adressen liefert; `GET /capabilities` meldet dann `publications: true`.
- **Client:** Reiter «Veröffentlichungen» mit Startangaben, fertiger Adresse samt
  «Kopieren» und einem Hinweis, wenn der Workflow Daten schreibt.
- Den Start selbst, mit Captcha und Ratenbegrenzung, bietet die Host-App an.

### Sicherheit

- **Bestätigungscodes: niemand sperrt eine Person mehr aus.** Bisher galt «je Adresse
  höchstens fünf Mails pro Stunde» für alle zusammen. Wer die Kennung einer Person kannte,
  konnte also fünfmal «Code senden» drücken und sie für eine Stunde aussperren. Jetzt
  zählt die Grenze je Adresse und Anfragendem (`MAX_PER_HOUR`, 5); je Adresse gehen
  insgesamt höchstens `MAX_PER_HOUR_OVERALL` (20) Mails pro Stunde hinaus. Nach aussen
  sieht es weiter gleich aus (ADR 13, Nachtrag 3.5).
  - Neuer Port `RequestOriginInterface`: Die Host-App nennt den Anfragenden, etwa die IP.
    Neuer letzter Konstruktor-Parameter `$origin` von `OtpRequestAction`, optional.
  - Neuer Port `RequesterAwareOtpThrottleInterface` (erweitert `OtpThrottleInterface`
    um `acquireFrom`). `PdoOtpThrottle` setzt ihn um; Spalte `requester_key` in
    `wf_otp_throttle` (Migration `3.4.0-001-otp-requester.sql`, auch in `schema.sql`).
  - Abwärtskompatibel: `OtpThrottleInterface` bleibt unverändert. Eigene Bremsen von 3.3
    und Host-Apps ohne `$origin` behalten das Verhalten von 3.3.

### Migration

- Neu: `3.3.0-002-publication.sql` und `3.4.0-001-otp-requester.sql`. Die Dateien tragen
  die Nummern aus der Coach-Admin, wo sie schon laufen; der Migrator merkt sich Dateinamen
  und holt fehlende in Reihenfolge nach, auch neben `3.4.0-001-rest-endpoint.sql`.
- Host-App: für Veröffentlichungen `ApiServices::$publications` setzen; für die Bremse je
  Anfragendem `RequestOriginInterface` an `OtpRequestAction` übergeben.

## [3.4.0] – 2026-12-04

Neuer Schritt «API-Aufruf»: Endpunkte an REST-Verbindungen mit JSON Schema für den
Payload, Zuordnung der Felder im Editor, leere optionale Teile werden nicht gesendet
(ADR 14).

### Engine

- **Endpunkte** (`RestEndpoint`, Tabelle `wf_rest_endpoint`, Migration
  `3.4.0-001-rest-endpoint.sql`): Name, Verbindung, Methode, relativer Pfad mit
  `{parametern}`, JSON Schema des Payloads (nur POST/PUT/PATCH) und Felder der Antwort
  (Name → Punkt-Pfad). Neuer Port `RestEndpointRepositoryInterface` (PDO und In-Memory);
  Verwaltung über `DataSourceAdmin` mit Protokoll. Eine Verbindung mit Endpunkten lässt
  sich nicht löschen; ohne Schreiberlaubnis sind nur GET-Endpunkte möglich.
- **Schema-Prüfung** mit `opis/json-schema` (Draft 2020-12). Erlaubt sind `type`,
  `properties`, `required`, `items`, `enum`, `format`, Grenzen und interne `$ref`; Varianten
  (`oneOf`, `anyOf`, `allOf`, `not`, `if`, …) werden mit klarer Meldung abgewiesen.
- **`PayloadBuilder`**: baut den Payload aus Schema und Zuordnung. `{{variable}}` übernimmt
  den Wert mit Typ, sonst wird Text gefüllt und in den Schema-Typ umgewandelt. Arrays mit
  festen Einträgen (`items`) oder je Element einer Liste (`each` + `item`). Leere optionale
  Felder, Objekte, Arrays und Array-Einträge fallen weg; `false` und `0` bleiben; `default`
  wird nicht eingesetzt. Danach Prüfung gegen das Schema; Fehler nennen nur Pfad und Regel,
  keine Werte (`PayloadInvalidException`, kein erneuter Versuch).
- **Aktion `api_call`** (`ApiCallAction`): Endpunkt, Pfad- und Query-Parameter, Payload,
  Ergebnis unter `as` (Standard `api`): `<as>Status`, `<as>Ok` und `<as>_<feld>` aus den
  Antwort-Feldern. 404 ist ein Ergebnis (`Ok` = false); andere 4xx scheitern dauerhaft,
  408/425/429/5xx und Netzfehler werden wiederholt. Prüfregel `ApiCallStepRule`
  (Endpunkt, Pfad-Parameter, Pflichtfelder).
- **API:** `GET /api-endpoints` (Katalog für den Editor), `GET|POST /data-sources/endpoints`,
  `GET|PUT|DELETE /data-sources/endpoints/{name}`; `capabilities.apiEndpoints`; die
  Verwendung einer Verbindung nennt ihre Endpunkte. OpenAPI 3.4.0.

### Client

- **Datenquellen → Endpunkte:** neuer Bereich mit Editor (Methode, Pfad mit erkannten
  Parametern, Schema als Text mit Prüfung im Browser und Serverfehlern am Feld,
  Antwort-Felder, Protokoll). Die Verbindung zeigt verwendende Endpunkte und sperrt das
  Löschen.
- **Schritt «API-Aufruf»:** neue Karte und Art. Das Formular zeigt das Schema als Baum
  (Typ, Format, Auswahlwerte, Beschreibung, «Pflicht»); je Feld eine Variable, ein eigener
  Wert oder nichts. Objekte verschachtelt; Arrays als feste Einträge, aus einer Liste
  (`item`/`item.<feld>`) oder als ganze Variable. Vorschau des Payloads mit denselben
  Weglass-Regeln; die Ergebnis-Variablen stehen Folgeschritten zur Verfügung.
- **Prüfungen im Editor:** `api_endpoint_missing`, `api_param_missing`,
  `api_required_unmapped` (Fehler), `api_unknown_field` (Hinweis).
- **Demo:** Verbindung «Demo-CRM» mit Endpunkt «Kontakt anlegen» (verschachtelte Adresse,
  optionale Telefonliste) und Ablauf «Kontakt im CRM anlegen»; Speicher-Schlüssel
  `wrkflw-demo-v3.14`.
- **E2E:** Endpunkt anlegen und Schritt «API-Aufruf» belegen (`e2e/api-call.spec.ts`).
  Editor-Tests warten vor dem Umbenennen auf den Wechsel des Schritts.

### Migration

- `backend/migrations/3.4.0-001-rest-endpoint.sql` ausführen (siehe `docs/migration-v3.md`).
- Host-App: `ApiCallAction` und `ApiCallStepRule` registrieren, den Endpunkt-Speicher an
  `DataSourceAdmin` (`endpoints:`) und `DataSources` übergeben.

## [3.3.0] – 2026-12-04

Startkontext im Schritt «Workflow», Bremse für Bestätigungscodes über Durchläufe hinweg,
Reiter «Datenquellen» nur bei Bedarf und Korrekturen im Editor.

### Startkontext im Schritt «Workflow» (F-39)

- **Engine:** `start_workflow` kennt `config.inputs` (Feld → `{{variable}}` oder Text mit
  Platzhaltern). Genau eine Variable übernimmt den Wert mit seinem Typ; leer heisst
  «nicht gesetzt»; Zuordnungen gehen gleichnamigen Werten des Eltern-Ablaufs vor. Das Kind
  erhält weiter den ganzen öffentlichen Kontext.
- **API:** Die Struktur in `GET /workflows` nennt den Startkontext (`inputs`: Name,
  Beschriftung, Pflicht).
- **Editor:** Der Schritt «Workflow» zeigt den Startkontext des gewählten Ablaufs; je Feld
  eine verfügbare Variable oder ein eigener Wert. Ein Pflichtfeld ohne Zuordnung und ohne
  gleichnamige Variable ist ein Fehler (`workflow_input_missing`). Beim Wechsel des Ziels
  fallen Zuordnungen zu unbekannten Feldern weg.
- **Demo:** «Archivierung» verlangt ein Aktenzeichen; «Antrag prüfen» ordnet es zu.

### Weitere Änderungen

- **Sicherheit:** Die Bremse für Bestätigungscodes liess sich umgehen. Die Sperre «keine
  zweite Mail in 60 s» stand nur im Kontext des Durchlaufs und galt nur für die zuletzt
  eingegebene Kennung. Wer zwischen Kennungen wechselte (A, B, A …) oder neue Durchläufe
  startete, löste jedes Mal eine Mail an A aus, und eine Obergrenze pro Stunde fehlte.
  Jetzt fragt `otp_request` vor jeder Mail den neuen Port `OtpThrottleInterface`: je
  Kennung und je Adresse eine Mail pro Minute, je Adresse höchstens fünf pro Stunde
  (`OtpRequestAction::MAX_PER_HOUR`), über Anfragen und Durchläufe hinweg. Der Port sieht
  nur Hashes. Gebremst sieht es nach aussen aus wie eine unbekannte Kennung (ADR 13,
  Nachtrag 3.3).
  - `PdoOtpThrottle` legt die Sendungen in der neuen Tabelle `wf_otp_throttle` ab
    (Migration `3.3.0-001-otp-throttle.sql`, auch in `schema.sql`).
  - Der neue letzte Konstruktor-Parameter `$throttle` von `OtpRequestAction` ist
    optional. Ohne ihn gilt die Sperre wie in 3.2.0 nur im Durchlauf; Host-Apps mit
    öffentlichen Links sollten ihn setzen.
- **Neu:** `GET /capabilities` meldet, welche optionalen Teile die Host-App eingeschaltet
  hat, bisher nur `dataSources`. Die Route kommt hinzu, bestehende Antworten bleiben gleich.
  Im Client lädt `WfCapabilities` die Angabe einmal und teilt sie.
- **Korrektur Oberfläche:** Ohne eingeschaltete Datenquellen fehlen die Routen unter
  `/data-sources`, der Reiter «Datenquellen» erschien aber trotzdem und zeigte beim Öffnen
  «404 Not Found». Jetzt erscheint er nur, wenn `dataSources` gilt. Wer die Seite direkt
  aufruft, liest eine Erklärung, und es gehen keine Anfragen an die fehlenden Routen.

- **Korrektur Editor:** Laden und unverändert Speichern änderte Text-Vergleiche. Der
  Assistent liest `ja`, `true` und Zahlen als Boolean bzw. Zahl (E-27), und 3.1.1 nahm
  jedes Literal auf: aus `context['a'] == 'ja'` wurde `== true`, aus `'nein'` ein
  `false`, aus `'5'` die Zahl 5. Im Assistenten öffnet sich jetzt nur, was er unverändert
  zurückschreiben kann (`assistantCondition()`); alles andere steht wortgleich unter
  «Erweitert». Schon so gespeicherte Versionen repariert das nicht.
- **Korrektur Editor:** Die Sonst-Zeile ist ein eigener Zustand (`mode: 'else'`) und wird
  nicht mehr aus dem leeren Feld abgeleitet. Bisher blieb nur eine per «Bedingung…»
  geöffnete Karte stehen; jede andere fiel beim Leeren des Felds und bei «Assistent» auf
  einen Ausdruck, den der Assistent nicht abbildet, zur Sonst-Zeile zurück, und auch die
  geöffnete verschwand beim Umbenennen des Schritts (9.14). Die Knopf-Ausgänge, die die
  Karte «Bestätigungscode» anlegt, sind entsprechend Sonst-Zeilen.
- **Korrektur Editor:** Der Wechsel nach «Erweitert» schrieb einen leeren Assistenten als
  `true` über den Ausdruck. Er nimmt die Bedingung jetzt nur mit, wenn sie eine hat, und
  der Weg zurück übernimmt einen Ausdruck, der in den Assistenten passt.
- `EditorTransition.mode` kennt zusätzlich `'else'`; ohne Bedingung gespeicherte
  Übergänge laden als `'else'` statt als `'raw'` mit `true`.

## [3.2.0] – 2026-12-03

Neuer Schritt «Bestätigungscode» (ADR 13).

- **Aktion an interaktiven Schritten:** Ein interaktiver Schritt darf eine `action`
  tragen; sie läuft beim Ereignis (nur bei den in `actionOn` genannten) nach dem
  Übernehmen der Eingaben und vor der Wahl des Übergangs.
  - `ActionResult::reject()` lehnt die Eingabe ab: Kontext gespeichert, Schritt bleibt,
    API 422 `input_rejected` mit `details.fields`.
  - Ein technischer Fehler lässt den Durchlauf unverändert: 503 `action_failed`.
- **Bestätigungscode:** `otp_request` sucht zur eingegebenen Kennung einen Datensatz und
  schickt einen 6-stelligen Code an dessen E-Mail-Feld (Vorlage mit `{{otpCode}}` oder
  Standardtext). `otp_verify` prüft ihn und liest wie der Datencheck ID und gewählte
  Felder in den Kontext.
  - Unbekannte oder mehrdeutige Kennung: keine Mail, gleiches Verhalten nach aussen.
  - Nur ein Hash im internen Kontext; keine zweite Mail innerhalb 60 s; Ablauf und
    Versuche je Code.
- **Editor:** Karte «Bestätigungscode» legt «Code anfordern» und «Code prüfen» verbunden
  an; Formulare für Tabelle, Suchfeld, E-Mail-Feld, Vorlage, Gültigkeit, weitere Felder
  und Versuche; eigene Farbe und Symbole; Prüfungen und Kontext-Variablen.
- **Runner:** Eine abgelehnte Eingabe erscheint am Feld statt im Fehler-Banner; das
  Code-Feld hat `autocomplete="one-time-code"`.
- **Verlauf:** nennt keine internen Ergebnis-Namen mehr.
- **Demo:** Ablauf «Bestätigung per Code» (Code 123456).

## [3.1.1] – 2026-11-06

Korrekturen aus der Umstellung der Coach-Admin.

- **Korrektur:** `ApiFactory::mount()` scheiterte in Host-Apps mit DI-Container
  (`AppFactory::create(null, $container)`, etwa PHP-DI): Slim bindet Gruppen-Closures an
  den Container, und die Gruppen der API waren statische Closures. Sie sind jetzt
  aufrufbare Objekte (`RouteGroup`); Test in `MountTest`.
- **Korrektur Editor:** Eine zusammengesetzte Bedingung wie
  `context['a'] == true and context['b'] == true` landete im Assistenten, der Wert
  verschluckte den Rest des Ausdrucks, und beim Speichern wurde daraus
  `context['a'] == 'true and …'`. `parseCondition()` nimmt jetzt nur ein Literal als
  Wert (Text, Zahl, `true`/`false`); alles andere bleibt im Modus «Ausdruck».
- **Korrektur Editor:** Ein automatischer Schritt ohne Aktion und ohne Ausgang gilt als
  Ende des Ablaufs, wie in der Engine, und nicht mehr als Fehler «Keine Aktion gewählt».
  Abläufe aus 2.x enden so (`done`) und liessen sich nicht aktiv speichern.

## [3.1.0] – 2026-11-05

Für die Umstellung der Coach-Admin.

- **`ApiFactory::mount()`** hängt die API als Gruppe in eine bestehende Slim-Anwendung
  (z. B. unter `/api/v1/wf`).
  - Zugriff, Body-Parsing und Fehlerformat gelten nur dort (`ErrorBoundaryMiddleware`).
  - Ein optionaler Guard entscheidet je Route nach den Rollen der Host-App
    (`RouteGuardMiddleware`, 403 `forbidden`).
  - ADR 11, Nachtrag.
- **Korrektur:** `WorkflowEngine\Version::ENGINE` meldet die echte Version (3.0.0 meldete
  noch `3.0.0-dev`); `docs/openapi.yaml` trägt 3.1.0.
- **HTML-Editor:** hebt auch Bausteine der Host-App `{{>name}}` hervor
  (`placeholderMatches()`), nicht nur Werte `{{feld}}`.

## [3.0.0] – 2026-11-05

Neubau von Engine und Client. Wer von 2.x kommt, folgt [`docs/migration-v3.md`](docs/migration-v3.md).

**Neu**
- **Datenmodelle** statt Lese- und Schreib-Ports.
  - Abläufe lesen und schreiben nur freigegebene Felder.
  - Ablage in der Datenbank, über REST, im Arbeitsspeicher oder eigen (ADR 9).
- **REST-Datenquellen ohne Code:**
  - Verbindungen mit verschlüsselten Zugangsdaten
  - SSRF-Schutz
  - Beispielabruf
  - Trigger mit Sperrfrist
  - Protokoll (ADR 10)
- **HTTP-API v3:**
  - Zugriff über einen Port mit Admin-Recht
  - ein Fehlerformat (ADR 11)
  - Abbrechen von Durchläufen
  - Zähler und Struktur für die Übersicht
- **Client 3.0** (ADR 12): Übersicht, Editor, Instanzen, Runner, Vorlagen mit
  E-Mail-tauglichen Tabellen, Datenquellen.
  - standalone und zoneless
  - Tokens, 12er-Raster, hell und dunkel
  - alle Texte aus einem Katalog
- **Demo** mit Ersatz-Backend oder mit Engine und MariaDB (`backend/demo/`, Beispieldaten
  9.13, `docs/demo.md`).
- **Abnahme** 9.14–9.16 als Playwright-Suiten, gegen beide Backends
  (`docs/abnahme.md`).

**Bricht gegenüber 2.x**
- **Engine und Ablage:**
  - Die Ports `DataProviderInterface`, `DataCatalogInterface`, `DataWriterInterface` und
    `DataWriteCatalogInterface` entfallen; Datenmodelle ersetzen sie.
  - Neues Schema über `bin/migrate.php`.
  - `WF_SECRET_KEY` für Datenquellen.
- **HTTP-API:** Fehler überall als `{error: {code, message, details?}}`;
  `/data-catalog` heisst `/data-models`; Statuscodes und Codes siehe Migration Kapitel 5.
- **Client:** neue API (`provideWorkflowAdmin`, `workflowAdminRoutes`,
  `<wf-workflow-runner>`); Angular ≥ 22.2.

### Neubau 3.0 – Phase 12: Demo, Abnahme, Release

- **Abnahme 9.15** (Punkte 1–14) als `e2e/abnahme.spec.ts`, breit und bei 375 px.
  `docs/abnahme.md` ordnet jedem Punkt aus 9.14–9.16 seinen Beleg zu.
- **Echtes Backend für die Demo:**
  - Host-App `backend/demo/services.php`: Ablage in MariaDB, Datenmodell `antrag` auf
    `demo_antraege`, Mail-Log, Datenquellen
  - Seed `backend/demo/seed.php` mit den Beispieldaten 9.13
  - Demo-Konfiguration `echt` mit Proxy
  - Suite `e2e-echt/` als eigener CI-Job mit MariaDB
- **Trigger:** wählbar sind alle Datenmodelle mit «Suchen», auch die der Host-App (bisher
  nur REST-Modelle).
- **Doku:** ADR 12 «Client-Architektur v3»; Migrationsleitfaden um Client und Coach-Admin
  ergänzt; README mit Installation und Demo.

### Neubau 3.0 – Phase 11: Datenquellen-UI

- **Reiter «Datenquellen»** (9.16) mit den Bereichen Verbindungen, Datenmodelle und Trigger.
  Bereich und Auswahl stehen in der Adresse (`?bereich=modelle&id=antrag`).
- **Verbindungen** (F-133 bis F-139):
  - Basis-URL nur `https://`; die Begründung der Engine erscheint am Feld
  - Anmeldung: keine, Bearer-Token, API-Schlüssel mit Kopfzeile, Benutzername und Passwort
  - Zugangsdaten nur «Hinterlegt»/«Ersetzen», nie angezeigt; Ersetzen speichert sofort
  - «Verbindung testen» zeigt nur Statuscode und Dauer
- **Datenmodelle** (F-140 bis F-143):
  - Vorgänge Laden/Suchen/Ändern/Anlegen mit erlaubten Methoden; leerer Pfad = aus
  - Trefferliste, Teilmenge
  - «Beispiel abrufen» als Baum; ein Klick übernimmt einen Wert als Feld
  - «schreibbar» nur mit Ändern oder Anlegen; «×» beim ID-Feld und bei verwendeten Feldern
    gesperrt, mit Grund
- **Trigger** (F-144, F-145):
  - nur Datenmodelle mit «Suchen», nur aktive Abläufe
  - Bedingungen (UND) mit Werten nach Feldtyp
  - Startkontext aus den Eingaben des Ablaufs, Pflichtangaben geprüft
  - Takt in Minuten oder Stunden (mindestens 5 Minuten), Sperrfrist, Schalter «Aktiv»
  - «Jetzt prüfen» zählt Treffer und startet nichts
- **Gemeinsam:**
  - Löschen gesperrt, solange verwendet
  - Feldfehler der Engine am Feld
  - Schutz vor ungespeicherten Änderungen auch beim Wechsel von Auswahl und Bereich
  - Protokoll je Objekt mit den letzten 5 Einträgen
- **Behoben:** Der Umschalter (Datenquellen-Bereiche, Vorlagen-Art) springt zurück, wenn
  der Wechsel wegen ungespeicherter Änderungen abgelehnt wird.
- **Demo:** Ersatz-Backend für `/data-sources/*` mit Verbindung `antrag-api`,
  REST-Modell `antrag`, Trigger `offene-antraege` und Protokoll.

### Neubau 3.0 – Phase 10: Vorlagen und HTML-Editor

- **Reiter «Vorlagen»** (9.11, E-40 bis E-43):
  - Liste je Art (E-Mail/Seite), Auswahl in der Adresse, «+ Vorlage»
  - ID (nach dem ersten Speichern fest), Name, Betreff, Inhalt mit Vorschau
  - Verwendung «Ablaufname · vN · Schritt» mit Link in den Editor
  - Löschen mit Rückfrage samt Anzahl Verwendungen; 409 `in_use` zeigt den Grund
  - Pill und Rückfrage bei ungespeicherten Änderungen, auch beim Wechsel der Vorlage (E-08)
- **HTML-Editor** (E-44 bis E-48, F-70 bis F-72):
  - Werkzeuggruppen Text, Struktur, Ausrichtung, Bearbeiten, Platzhalter, Einfügen, Ansicht
  - E-Mail-Tabellen (3×3 mit Kopfzeile, Zeile/Spalte ±): Inline-Rahmen und -Abstände,
    Breiten in Prozent; «2 Spalten» als Layout-Tabelle
  - Bild-URL inline, Bild-Upload über `provideWorkflowAdmin({ uploadImage })`; keine Daten-URLs
  - eigener Platzhalter, Vorschläge aus den verwendenden Abläufen
  - HTML-Quelltext und Vorschau mit Beispielwerten im abgeschotteten `iframe`
- **Sicherheit (Engine):** `send_email` escapt Kontextwerte im HTML-Inhalt; der Betreff
  bleibt Klartext. `PlaceholderRenderer::render()` hat dafür die Option `html`.
- **Demo:** Vorlagen speichern, löschen und Verwendung im Ersatz-Backend; neue Vorlage
  `antrag-ok` mit Tabelle und Button für den Schritt `bestaetigung`; Demo-Bildupload.

### Neubau 3.0 – Phase 9: Runner

- **`<wf-workflow-runner [instanceId]>`** stellt Durchläufe generisch dar (F-50, F-85):
  - Titel, Beschreibung und Seitenvorlage; Platzhalter werden escaped
  - Text-, Ja/Nein-, Anzeige- und Datei-Felder, vorbelegt aus dem Kontext
  - ein Knopf je Ereignis mit seiner Beschriftung (F-52)
  - «Ein Schritt zurück», nur wenn möglich (F-56)
  - Warte-, Lauf-, End- und Fehlerzustände in Klartext (F-22, F-23)
  - Ausgänge `finished` und `stepChange`
- **Doppelklicksicher (Q-04):** jedes Absenden mit `Idempotency-Key`; nach einem Netzfehler
  sendet «Erneut versuchen» denselben Schlüssel.
- **Datei-Upload über die Host-App** (F-54): `provideWorkflowAdmin({ uploadFile })`.
  - Eine Ablehnung erscheint mit Grund am Feld, und der Schritt bleibt offen.
  - Bei Erfolg geht der zurückgegebene Wert mit dem Ereignis.
  - Ohne Funktion erscheint ein Hinweis.
- **Admin:** «Bearbeiten» im Reiter «Instanzen» öffnet wartende Durchläufe unter
  `instanzen/:id`. Editor, Instanzen und Runner werden erst bei Bedarf geladen.
- **Demo:** Seite «Durchspielen» (Workflow starten und durchspielen). Das
  Ersatz-Backend startet Durchläufe, verarbeitet Ereignisse samt Idempotenz und «zurück».
  Der Demo-Upload nimmt PDF bis 5 MB an.

### Neubau 3.0 – Phase 8: Übersicht und Instanzen

- **Übersicht «Workflows»** (9.2, E-60 bis E-68):
  - eine Zeile je Workflow mit Vorschaubild (gleiche Berechnung wie die Ablauf-Vorschau,
    verkleinert statt abgeschnitten), Name, ID, Version, Status, Schritten, Durchläufen und
    Änderungsdatum
  - Suche und Statusfilter; Zeile öffnet den Editor, auch per Tastatur
  - ältere Versionen im Aufklapper: «Ansehen» öffnet schreibgeschützt, «×» entfernt nach
    Rückfrage, gesperrte Versionen mit Grund
  - leere Zustände; auf schmalen Flächen Karten mit dem Bild oben
- **Instanzen:**
  - Statusfilter (in der Adresse), Tabelle mit Workflow und Version, Subjekt, Schritt in
    der Farbe seiner Art, Status mit Fehlergrund, nächstem Lauf und Aktualisierung
  - «Verlauf» klappt den Verlauf in Sätzen auf, nur mit Feldnamen (F-90, F-91)
  - **Durchlauf abbrechen** mit Rückfrage (offener Punkt 4); «Weitere laden» in Schritten
    von 50
- **API:** `GET /workflows` liefert `olderRunning`, die laufenden Durchläufe auf älteren
  Versionen («1 laufend auf v2», E-66).
- **Demo:** Beispieldurchläufe nach 9.13 mit Verlauf, Fehlschlag, Timer und Abbrechen;
  `antrag-pruefung` in drei Versionen, `mahnung` als Entwurf.
- **Korrekturen:**
  - Linkfarbe der Grundstile überschreibt keine Knöpfe mehr.
  - Breite Tabellen scrollen in ihrer Zone statt der ganzen Seite.

### Neubau 3.0 – Phase 7: Editor

- **Editor als eigene Seite** (`workflows/neu`, `workflows/:id`, `workflows/:id/v/:version`
  schreibgeschützt):
  - Kopfleiste mit Status und Ansicht, Meldungen, Ablauf-Vorschau, Seitenspalte und Detail
    (3/9 von 12 Spalten), «Schritt hinzufügen» mit sechs Karten
  - Store mit Signals (`EditorStore`) statt mutierter Objekte
- **Ablauf-Vorschau:** Verzweigungen mit Spuren, Zusammenführung und einspurigem Rest
  (Port aus 2.x); Knopftext statt «SONST», wenn ein Ausgang nur an einem Knopf hängt;
  einklappbar mit Speicherung.
- **Schritte:**
  - Formulare je Art: Interaktiv mit Eingabefeldern und Datei-Prüfung, Automatisch mit
    Aktionsfeldern nach Typ, Timer, Workflow, Datencheck, Daten schreiben mit Bedingung
    «Nur wenn / Sonst»
  - Umbenennen zieht Übergänge und Start-Schritt mit; doppelte Namen sind gesperrt.
  - Löschen schliesst die Lücke und lässt sich rückgängig machen.
  - Schrittliste per Tastatur bedienbar.
- **Übergänge:** Sonst-Zeile und Bedingungskarte; «Bedingung…» öffnet den Assistenten
  (sechs Vergleiche, Ausdruck sichtbar), «Erweitert» für eigene Ausdrücke, Knopftext und
  Vorschau der Knöpfe an interaktiven Schritten.
- **Laufende Prüfung:** lokal sofort und beim Server (`/workflows/validate`, entprellt);
  Hinweise erscheinen am Schritt, in der Liste und im roten Kasten. «Aktiv» speichert nur
  ohne Hinweise, Entwurf und Inaktiv auch mit.
- **Weitere Funktionen:**
  - JSON-Ansicht mit Übernahme; ungültiges JSON bleibt mit Meldung stehen.
  - Speichern in der JSON-Ansicht speichert den Text.
  - Schutz vor Verlust beim Verlassen.
- **HTML-Editor** (TipTap 3) für E-Mail-Inhalte:
  - Formatierung, Listen, Link und Knopf mit Adresse im Editor statt Browser-Dialog
  - Platzhalter aus den Kontext-Variablen
  - wird erst bei Bedarf geladen (`@defer`)
- **Definition wie v3 sie liest:** Knopftext am Übergang (`label`), Seitenvorlage in
  `ui.template`, kein `ui.events`; die 2.x-Schlüssel `ui.eventLabels` und `ui.templateId`
  werden weiter gelesen.
- **Demo:** Ersatz-Backend im Browser mit dem Beispiel `antrag-pruefung`; E2E-Tests für den
  Editor.

### Neubau 3.0 – Phase 6: Client-Fundament

- **Gestaltung:** `styles/wf.css` mit Tokens `--wfb-*` nach dem Design-Canvas (hell und
  `data-theme="dunkel"`), 12er-Raster mit Container Queries (breit, mittel, schmal mit
  44-px-Touch-Zielen) und Grundstilen. Wird als Asset der Library ausgeliefert.
- **Bausteine:** `wf-icon` (sechs Schritt-Arten und Werkzeug-Icons), `button[wfButton]`,
  `wf-segment` (Radiogruppe mit Pfeiltasten), `wf-pill` mit Statusfarben, `wf-field`
  (verknüpft Label, Hinweis und Fehler per ARIA), `wf-banner`, Rückfrage-Dialog auf
  `<dialog>`, Meldungen mit «Rückgängig» (`WfToastService`), Darstellung hell/dunkel/System.
- **Texte:** Katalog `MESSAGES_DE` mit `WfI18n`/`wfT`; die Host-App ersetzt Texte über
  `provideWorkflowAdmin({ messages })`. Ein Test sucht feste Texte in Templates.
- **Konfiguration und API:** `provideWorkflowAdmin({ apiBaseUrl, apiKey | authToken,
  messages, theme })`; `WorkflowApi` für alle Routen der API v3 mit Fehlern als
  `WfApiError`; Listen als `httpResource` (`WorkflowResources`). Der Anmelde-Header geht
  nur noch an `apiBaseUrl` (der Interceptor aus 2.x schickte ihn an jede Adresse).
- **Shell und Routen:** `workflowAdminRoutes` mit den Reitern Workflows, Instanzen, Vorlagen
  und Datenquellen (vorerst Platzhalter). Schutz vor Verlust ungespeicherter Änderungen
  (E-08): `wfUnsavedChangesGuard` mit «Verwerfen / Im Editor bleiben / Speichern und
  verlassen» und `wfBeforeUnload()`.
- **Demo:** Admin-Oberfläche unter `/admin`, alle Bausteine unter `/bausteine`; E2E für
  Reiter, Tastatur, Dialog, Dunkelmodus und 375 px.

### Neubau 3.0 – Phase 5: HTTP-API

- **Routen** (`WorkflowEngine\Http`, ADR 11):
  - aus 2.x übernommen: starten, anzeigen, aktueller Schritt, Ereignis, zurück, Verlauf,
    Definitionen, Aktionen, Vorlagen
  - neu: `GET /instances` mit Filtern und Anzahl je Status, `POST /instances/{id}/cancel`,
    `GET /workflows` mit Struktur und Zählern, `GET /workflows/{id}/versions[/{v}]`,
    `POST /workflows/validate`, `GET /data-models` (ersetzt `/data-catalog`),
    `GET /upload-handlers` (endlich registriert, neuer Port `UploadHandlerCatalogInterface`)
  - `/data-sources/{connections,models,triggers,audit}` mit Test, Beispielabruf,
    «Jetzt prüfen» und Verwendung; nur mit Admin-Recht
- **Zugriff über einen Port:** `AccessResolverInterface` liefert Person und Admin-Recht
  (F-104); mitgeliefert `ApiKeyAccessResolver` (`WF_API_KEY`) und `OpenAccessResolver`
  (nur Entwicklung). Ohne Zugriff 401, Datenquellen ohne Admin-Recht 403.
- **Ein Fehlerformat** `{error: {code, message, details?}}` überall, auch beim Löschen
  einer Version; Übersetzung der Ausnahmen an einer Stelle (`ErrorMapper`), 500 ohne
  Einzelheiten.
- **Speichern:** «Aktiv» nur fehlerfrei; Entwurf und Inaktiv mit Prüffehlern möglich
  (`validation` in der Antwort).
- **Zugangsdaten** erscheinen in keiner Antwort; Tests prüfen alle Datenquellen-Antworten
  und das Protokoll.
- `api/index.php` lädt die Verdrahtung der Host-App über `WF_API_BOOTSTRAP`.
- `docs/openapi.yaml` v3 (OpenAPI 3.1); ein Test gleicht sie mit den Routen ab.
- `InMemoryWorkflowRepository` setzt jetzt auch Definitionsverwaltung und Instanzliste um
  (gleiche Regeln wie die PDO-Ablage).

### Neubau 3.0 – Phase 4: REST-Datenquellen und Sicherheit

- **REST-Datenmodelle** (`WorkflowEngine\Rest`, ADR 10): `RestConnection` und
  `RestModelSpec` (Vorgänge Laden/Suchen/Ändern/Anlegen mit Pfad, Trefferliste, Teilmenge,
  Feldpfade) werden zu einem `DataModel` mit Persistenz `rest`. `RestPersistence` liest und
  schreibt verschachteltes JSON; Abläufe sehen keinen Unterschied zur Datenbank.
- **Zugangsdaten:** `SodiumSecretStore` (secretbox, `WF_SECRET_KEY`, alte Schlüssel in
  `WF_SECRET_KEYS_OLD`), `Secret` erscheint nie im Klartext in Logs, Dumps oder JSON;
  `bin/rotate-secret-key.php` für Schlüssel erzeugen und wechseln (F-135).
- **SSRF-Schutz:** `UrlGuard` (nur HTTPS, interne Adressbereiche gesperrt, Allowlist) und
  `SafeHttpClient` (angeheftete IP, geprüfte Weiterleitungen, Zeit- und Grössenlimit,
  F-136, F-144).
- **Fehlerarten:** 404 = nicht gefunden, 429/5xx/Netz = technisch mit Wiederholung, andere
  4xx = dauerhaft; Meldungen ohne Antworttext.
- **Verwaltung:** `DataSourceAdmin` mit allen Prüfungen und Sperren, Verbindungstest,
  Beispielabruf, Trigger-Prüfung und Protokoll (`AuditLogInterface`, F-145). Neue Ports
  `RestConnectionRepositoryInterface`, `RestModelRepositoryInterface`,
  `AdminTriggerRepositoryInterface`, `ModelUsageQueryInterface`, `TriggerSourceInterface`.
- **Admin-Trigger:** `AdminTriggerSource` liefert dem Runner fällige Trigger mit Takt und
  Sperrfrist (`WorkflowRunner::addTriggerSource()`).
- **Ablage:** Migration `3.0.0-002-rest.sql` (`wf_rest_connection`, `wf_rest_model`,
  `wf_trigger`, `wf_audit`), `PdoDataSourceStore`; Integrationstests prüfen, dass keine
  Zugangsdaten im Klartext in der Datenbank stehen.

### Neubau 3.0 – Phase 3: Ablage, Hintergrundlauf, Migration

- **Ablage in MariaDB:** `PdoWorkflowRepository` für Engine, Definitionsverwaltung,
  Instanzliste und Warteschlange des Hintergrundlaufs; `PdoTemplateRepository`.
  Zeitpunkte kommen aus der Uhr, auch `updated_at` und der Verlauf.
- **Neue Ports nach Nutzer:** `DefinitionRepositoryInterface` (speichern, Übersicht mit
  Zählern und Struktur fürs Vorschaubild, Versionen, Entfernen mit Grund,
  Vorlagenverwendung inkl. Seitenvorlagen), `InstanceQueryInterface` (Liste mit Filter,
  Anzahl je Status), `InstanceQueueInterface` (fällige Durchläufe belegen) und
  `TriggerLockInterface` (Sperrfrist).
- **Speichern:** «Entwurf»/«Inaktiv» überschreibt nur, solange kein Durchlauf auf die
  aktuelle Version verweist; sonst entsteht eine neue Version (ADR 3, Nachtrag).
  Abgebrochene Durchläufe zählen nicht als laufend.
- **Hintergrundlauf:** `WorkflowRunner::tick()` weckt fällige Durchläufe, nimmt hängende nach
  der Lease wieder auf und startet Trigger mit Sperrfrist je Datensatz (`PdoTriggerLock`,
  F-143, offener Punkt 2). Fehler betreffen nur ihren Durchlauf. `bin/run-workflows.php`
  lädt den Runner der Host-App über `WF_BOOTSTRAP`.
- **Migration:** `SchemaMigrator` und `bin/migrate.php` legen eine leere Datenbank an oder
  ziehen eine 2.x-Datenbank nach (`migrations/3.0.0-001-v3.sql`). Laufende 2.x-Durchläufe
  und 2.x-Definitionen funktionieren danach unverändert. Leitfaden: `docs/migration-v3.md`.
- **Doppelklick:** Ein bereits angewendetes Ereignis ist auch dann ein No-op, wenn der
  Durchlauf inzwischen beendet ist.
- Integrationstests gegen MariaDB: Repository, `SKIP LOCKED` mit zweiter Verbindung, Lease,
  Vorlagen, Sperrfrist, Migration aus 2.x und der Beispielablauf 9.13 Ende-zu-Ende mit
  Runner.

### Neubau 3.0 – Phase 2: Datenmodelle

- **Datenmodelle** (`WorkflowEngine\Model`, ADR 9) ersetzen die Ports `DataProviderInterface`,
  `DataCatalogInterface`, `DataWriterInterface` und `DataWriteCatalogInterface`. Ein Modell
  beschreibt Felder mit Typ (Text, Zahl, Ja/Nein, Datum, Zeitpunkt) und Zuordnung zur
  Ablage, Freigaben je Feld und Vorgang, eine feste Teilmenge und Regeln (F-110 bis F-128).
  Die Host-App legt Modelle im Code fest: `DataModel::define('antrag', 'Anträge')->…->build()`.
- **DataGateway** mit genau vier Vorgängen (laden, suchen, ändern, anlegen): prüft Freigaben
  und Typen, wendet Regeln an, schreibt nur Geändertes und gibt die Herkunft (Ablauf,
  Version, Durchlauf, Schritt) an die Persistenz weiter. «Nicht gefunden» und «nichts
  geändert» sind Antworten, keine Fehler.
- **Persistenzen** über `PersistenceInterface`: `PdoTablePersistence` für Tabellen der
  Host-App (quotierte Bezeichner, gebundene Werte, Teilmenge bei jedem Vorgang, Typumwandlung
  für MariaDB) und `InMemoryPersistence`. Eigene Persistenzen registriert die Host-App.
- **check_data / write_data** neu auf Datenmodellen, Definitionsformat unverändert (F-114).
  `write_data` schreibt nur Geändertes; `<as>Count` zählt die tatsächlich geänderten Felder.
  Ein Wert, der nur aus einem Platzhalter besteht, behält seinen Typ.
- **Dauerhafte Fehler** (`PermanentFailureInterface`): ungültige Werte, Regelfehler, fehlende
  Freigaben und unbekannte Modelle lassen den Durchlauf sofort fehlschlagen, ohne die
  Wiederholungen nach Q-01.
- **Prüfung beim Speichern:** `DataModelStepRule` (Modelle, Felder, Freigaben, kein «alle
  Felder») und `KnownActionRule` (nur registrierte Aktionen) melden Fehler am Schritt (F-118).
- **Katalog** für Editor und API, abgeleitet aus den Modellen (`DataCatalog`).
- **Trigger:** Port `TriggerInterface` mit `TriggerStart`; `ModelSearchTrigger` startet je
  Treffer einer Suche einen Durchlauf mit zugeordnetem Startkontext.
- Der Beispielablauf `antrag-pruefung` aus 9.13 läuft jetzt vollständig, mit Datencheck und
  Daten schreiben gegen das Modell `antrag` aus 5.6. 157 Unit-Tests, dazu
  Integrationstests der Tabellen-Persistenz gegen MariaDB.

### Neubau 3.0 – Phase 1: Engine-Kern

- **Definitionen:** `DefinitionParser` liest das 2.x-Format unverändert (F-114) und erkennt
  doppelte Schrittnamen schon im JSON, statt sie stillschweigend zu überschreiben.
  Schritt-Arten, Instanz-Status und Verlaufsarten sind Enums mit den Werten aus 2.x.
- **Prüfung:** `DefinitionValidator` liefert einen `ValidationReport` mit Fehlern je
  Schritt und Übergang (Code, Text), alle auf einmal (F-05, F-06). Neu: negative
  Wartezeit. Erweiterungspunkt `StepRuleInterface` für Prüfungen der Host-App (F-118).
- **Engine:** aufgeteilt in `TransitionSelector`, `EventPayloadFilter`, `RetryPolicy`,
  `IdempotencyGuard`, `WakeTimeCalculator` und `BackTargetFinder`. Zeit kommt über
  PSR-20 (`psr/clock`); Einstellungen über `EngineOptions`.
- **Abbrechen:** `WorkflowEngine::cancel()` (offener Punkt 4). Ein abgebrochenes Kind weckt
  den wartenden Eltern-Ablauf mit `subWorkflow.status = cancelled`; ein abgebrochener
  Eltern-Ablauf bricht sein erwartetes Kind mit ab. Der Rücksprung (F-56) bleibt wie in 2.x.
- **Eingabefilter:** Standard ist jetzt `Enforce` (ADR 6, offener Punkt 1).
- **Robuster:** Ereignisse werden nur an wartenden interaktiven Schritten angenommen, nicht
  an Durchläufen, die auf ein Kind warten; ein zu früh geweckter Durchlauf bleibt
  unverändert; eine Mail ohne Empfänger oder mit fehlender Vorlage ist ein technischer
  Fehler mit Wiederholung statt eines stillen Versands.
- **Bedingungen:** nur `context`, `now` (aus der Uhr), `days()`, `hours()`, `minutes()` und
  Funktionen, die die Host-App über `ExpressionFunctionProviderInterface` freigibt (F-100).
- **Platzhalter:** `PlaceholderRenderer` für alle Aktionen, mit Pfaden (`{{subWorkflow.status}}`)
  und `{{now}}`, `{{now.datetime}}`, `{{now.year}}`.
- **Aktionen:** `send_email` und `start_workflow` mit lesbarer Bezeichnung für den Editor;
  `ActionResult` statt magischer Rückgabeschlüssel.
- 93 Unit-Tests mit In-Memory-Fakes und eingefrorener Uhr, darunter der Beispielablauf
  `antrag-pruefung` aus 9.13 auf beiden Pfaden.

### Neubau 3.0 – Phase 0: Fundament

- Neues Gerüst für Engine und Client auf dem Branch `v3` (ADR 8).
- Backend: PHP ≥ 8.4, Slim 4, Symfony ExpressionLanguage/HttpClient 7.4, libsodium;
  PHPUnit 12, PHPStan Level max, php-cs-fixer (PSR-12). `WorkflowEngine\Version` mit
  Engine- und API-Version.
- Integrationstests gegen MariaDB über `WF_DB_DSN`; die Basisklasse räumt die
  Test-Datenbank vor jedem Test vollständig auf.
- Frontend: Angular 22 zoneless, Library `@apollo29/workflow-client` 3.0.0-dev und
  Demo-App; Unit-Tests mit Vitest, End-to-End mit Playwright (breit und 375 px).
- CI für `main` und `v3`: Backend gegen PHP 8.4 und 8.5 mit MariaDB, Frontend mit
  Builds, Vitest und Playwright.
