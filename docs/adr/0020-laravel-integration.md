# 20. Laravel-Integration im Engine-Paket

Status: akzeptiert (2026-12-22, 4.0, #46).

## Kontext

Eine Laravel-App muss heute alles selbst verdrahten: Ablage, Migrationen, Mail, Zugangsdaten, Cron und
API. Zwei Dinge gehen dabei leicht schief: Aktionen laufen in einer offenen Transaktion der App, und
Dienste halten unter Octane oder im Queue-Worker den Zustand der letzten Anfrage. #46 liefert dafür eine
fertige Integration. Composer liest über ein VCS-Repository nur die `composer.json` im
Wurzelverzeichnis; ein zweites Paket aus diesem Repo wäre nicht direkt installierbar.

## Entscheid

### Ort

- Die Integration ist Teil von `apollo29/workflow-engine`: Verzeichnis `laravel/`, Namensraum
  `WorkflowEngine\Laravel`, Anmeldung über `extra.laravel.providers`. Ihre Abhängigkeiten für Tests
  stehen in `laravel/composer.json`.
- `laravel/framework` steht unter `suggest`, die Untergrenze 13 unter `conflict`.
- Der Kern kennt die Integration nicht und verlangt aus Laravel nur `illuminate/database` (ADR 16, 17).
  `tools/check-core.sh` prüft beides.

### Dienste

- Alle Dienste sind `scoped`: neu je Anfrage und je Job. Benutzer, Anfrage und Verbindung stehen in
  keinem Singleton.
- Die Host-App ersetzt jeden Anschluss durch eine eigene Bindung des Interfaces aus
  `WorkflowEngine\Contracts`. Uhr und Logger der App bindet das Paket nicht um.
- `config/wrkflw.php` enthält nur einfache Werte und Klassennamen, `env()` nur dort. Eine falsche Angabe
  nennt den Schlüssel, nie den Wert.
- Verbindung und Präfix liefert `StorageLocatorInterface`, Vorgabe aus der Konfiguration. Eine App mit
  mehreren Mandanten gibt eine eigene Klasse an oder wechselt mit `StorageSwitch::using()`.

### Offene Transaktionen der App

Automatische Schritte laufen direkt in `start()` und `handleEvent()`. In einer offenen Transaktion gingen
Mails und API-Aufrufe vor dem Commit hinaus und liessen sich nicht zurückrollen. Der Container liefert
darum `TransactionAwareEngine`:

| Aufruf in einer offenen Transaktion | Verhalten |
| --- | --- |
| `start()` | legt den Durchlauf an (`prepareStart()`), lässt ihn nach dem äussersten Commit laufen |
| Ereignis, Zurück, Entscheid, Abbruch, `advance()`, `continueStart()` | `OpenTransactionException`; sie nennt `DB::afterCommit()` |

- Als offen zählt eine Transaktion auf der Verbindung der Engine oder dort, wo die Queue der Mails ihre
  Jobs ablegt. Sonst nähme der Rollback einer Transaktion der App eingereihte Mails mit, während der
  Durchlauf weiterliefe. Liegt die Queue auf einer anderen Verbindung als die Engine, wirft dort auch
  `start()`, denn der Rollback nähme den Durchlauf nicht zurück. Gefragt wird der
  Transaktions-Verwalter von Laravel, nicht `transactionLevel()`: So zählt die Transaktion nicht, die
  `RefreshDatabase` um jeden Test legt.
- Ein Fehler beim Weiterlaufen nach dem Commit geht an den Exception-Handler, nicht an den Aufrufer.
  Der Hintergrundlauf übernimmt den Durchlauf nach Ablauf der Lease.
- `WorkflowEngine` ist dafür nicht mehr `final`. Die Alternative, ein eigener Dienst vor der Engine,
  liesse den ungeschützten Weg offen: Aktionen, API und Hintergrundlauf bekommen alle die Engine.

### Mails

- Mails gehen als verschlüsselter Job in die Queue (`WorkflowMail`), ohne den Kontext des Durchlaufs.
  Für die Engine ist die Mail damit erledigt. Es wiederholt immer nur eine Stelle: die Queue die
  Zustellung, die Engine alle übrigen Aktionen.
- Eingereiht wird sofort, nicht mit `ShouldQueueAfterCommit`: Das wartet auf jede offene Transaktion, auch
  auf unbeteiligten Verbindungen, und verwirft die Mail still bei deren Rollback.
- Nimmt die Queue die Mail nicht an, wiederholt die Engine. Am Durchlauf steht nur die Art des Fehlers.
- Adressen prüft der Adapter vor dem Einreihen. Eine ungültige lässt den Durchlauf sofort fehlschlagen.
- Eine endgültig gescheiterte Mail meldet das Laravel-Ereignis `WorkflowMailFailed`, ohne Betreff und
  Inhalt.
- Bei der Queue `sync` kommt der Fehler direkt zurück. Dann wiederholt die Engine, und es gibt kein Ereignis.

### API und Rechte

- Das Paket trägt alle Routen der Engine ein (`Routes::all()`) und übersetzt nur; Regeln der API bleiben in
  `WorkflowApi` (ADR 16). Davor fragt es die App über Gates: `wrkflw.admin`, `wrkflw.start`,
  `wrkflw.view`, `wrkflw.continue`.
- **Ohne Regel ist alles zu.** Was der Controller keiner Regel zuordnet, ist Verwaltung, auch eine neue Route
  der Engine. Ein Test verlangt für jede Route aus `Routes::WITHOUT_ADMIN` eine Zuordnung.
- **Vorgabe für einen Durchlauf: wer ihn gestartet hat.** Dafür merkt sich die Engine die Person
  (`start(startedBy:)`, `WorkflowInstance::startedBy()`), leitet selbst aber keine Rechte daraus ab
  (ADR 11). Der Bezug (`subjectId`) taugt nicht: Ihn wählt der Browser. Auch wer eingereicht hat, zählt nicht,
  sonst behielte die Person nach einer Übergabe den Zugriff.
- Die Vorgabe schliesst aus: Übergabe an andere, Durchläufe ohne startende Person und öffentliche Links. Dafür
  setzt die App eigene Regeln. Zu eng fällt sofort auf, zu weit nicht.
- **ID der Person:** Morph-Name des Benutzermodells und Schlüssel (`UserActor`). Nur `user:<Schlüssel>` gäbe zwei
  Personen aus zwei Benutzertabellen dieselbe ID und damit Zugriff auf fremde Durchläufe. Umgekehrt gäben zwei
  Modelle auf derselben Tabelle einer Person zwei IDs und hebelten das Vier-Augen-Prinzip aus. Ist beides nicht
  sicher ausgeschlossen, lehnt die Integration ab, bis die App einen eigenen `actor` angibt. Sie steht dauerhaft in den
  Tabellen; eine Morph-Map macht sie unabhängig vom Klassennamen.
- Fremd heisst 404 mit derselben Antwort wie unbekannt. Bei einem Unter-Ablauf zählt der oberste.
- **Verwalten heisst nicht Einsicht:** `wrkflw.admin` öffnet kein fremdes Formular, denn dort stehen heikle
  Werte. `GET /instances/{id}` darf sie, ohne heikle Werte.
- Auch Anmeldung und CSRF antworten im Fehlerformat, nie mit einer Umleitung (`ApiFormat`). Den Body liest der
  Controller roh, weil Laravel Texte kürzt und aus `''` `null` macht.
- Platzhalter heissen `{wrkflw_id}` statt `{id}`, damit Muster und Bindungen der App nicht greifen.

**Verworfen:** Policies für `WorkflowInstance`. Sie hängen an einer Klasse der Engine, und Verwaltung und
Start haben keinen Durchlauf. Ein Gate darf weiterhin auf eine Policy-Methode zeigen.

### Oberfläche

- Blade-Komponenten schreiben die Web Components aus ADR 19, je Element eine, und sonst nichts. Ein einziges Skript
  (`wf-laravel.js`) lädt die Bundles, deren Elemente dastehen, und liest CSRF-Token und Adressen aus einem
  `<meta>`. So gibt es kein Inline-Skript, keine Import-Map und nach einer Turbo-Navigation keine alten Werte.
- **Die fertigen Bundles liegen im Repository** (`laravel/resources/dist`): Ein Laravel-Host hat oft kein Node, und
  Composer liefert nur, was eingecheckt ist. `npm run build:laravel` schreibt sie, der Frontend-Job vergleicht sie mit dem
  Quellstand. Preis: rund 1 MB je Änderung am Frontend in der Git-Geschichte, ohne Source-Maps.
- Alle Dateien tragen ihre Fassung in der Adresse. Ein Zwischenspeicher mischt so keine alten und neuen.
- Formulare ohne JavaScript und der Upload des Runners nutzen `StepForms` und dieselben Gates wie die API.
- Seitenvorlagen filtert das Paket immer selbst, mit den Listen aus `HtmlSanitizerInterface`. Ein Filter der App läuft
  davor: Ein Fehler darin öffnet nichts. `symfony/html-sanitizer` steht unter `suggest`; fehlt es, scheitert der
  Schritt laut, statt ungefiltertes HTML zu zeigen.

### Zugangsdaten

`LaravelSecretStore` verschlüsselt mit dem `APP_KEY` und liest mit `APP_PREVIOUS_KEYS` auch ältere Texte.
`wrkflw:rotate-secrets` verschlüsselt neu.

### Hintergrundlauf

`wrkflw:run` läuft jede Minute über den Scheduler, mit einer Sperre von 10 Minuten. Sie verhindert nur,
dass sich Läufe stauen; doppelt verarbeitet wird auch ohne sie nichts (ADR 4). ADR 2 gilt weiter: Die
Engine selbst braucht keine Queue, nur die Mails dieser Integration nutzen eine.

## Folgen

- Ein `composer require` genügt, Engine und Integration passen immer zusammen. Die Engine lässt sich
  dafür nicht mehr in Laravel 12 installieren.
- Eine App, die 4.0 schon selbst verdrahtet hat, bekommt mit der Anmeldung Migrationen und Scheduler
  dazu. Sie stellt um oder schaltet sie ab (`docs/laravel.md`).
- `migrate:rollback` entfernt die Tabellen der Engine nicht, damit keine Durchläufe verloren gehen.
- Ein Ereignis nach dem Commit geht bei einem Absturz dazwischen verloren. Wer das nicht darf, merkt es
  sich in derselben Transaktion (`docs/laravel.md`).
