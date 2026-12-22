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

**Ohne Laravel:** eine Klasse mit `WorkflowEngine\Contracts\ContentCipherInterface` schreiben und **allen vier**
Ablagen mitgeben:

```php
$workflows = new DatabaseWorkflowRepository($db, $clock, cipher: $cipher);
$approvals = new DatabaseApprovalRepository($db, $clock, cipher: $cipher);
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
| Kommentare an Freigaben | Titel, Rolle, Stufe, Frist, ID und Name der entscheidenden Person |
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
übrigen ab. Listen zeigen anstelle des unlesbaren Inhalts einen Hinweis. Stimmt der Schlüssel wieder, läuft er von selbst weiter, spätestens nach Ablauf der Lease.

Was unterdessen gespeichert wurde, ist mit dem falschen Schlüssel verschlüsselt: neue Durchläufe und alte, noch
lesbare, die weiterliefen. Er muss danach zum Lesen weiter angegeben sein (`APP_PREVIOUS_KEYS`).

`forget` funktioniert auch ohne passenden Schlüssel. Nur mit `--clear-comments` bricht es ab und nennt den Eintrag,
bevor sich etwas ändert.

Fällt der Dienst erst aus, nachdem `start()` den Durchlauf angelegt hat, wirft `start()` zwar, aber der
Hintergrundlauf führt ihn weiter. Seine ID steht dann in `ContentCipherException::$createdInstanceId`. Ein zweiter
Versuch legte einen weiteren Durchlauf an.

Eine Ausnahme: Fällt ein Schlüsseldienst genau dann aus, wenn ein im Hintergrund beendeter Unter-Ablauf sein
Ergebnis übergibt, wartet der Eltern-Ablauf weiter, ohne dass ihn jemand weckt. In der Übersicht steht er auf
«wartet», der Unter-Ablauf ist beendet. Er lässt sich dann nur abbrechen.

Dasselbe wie bei einem falschen Schlüssel passiert, wenn die Verschlüsselung wieder ausgeschaltet wird:
Verschlüsselte Durchläufe lassen sich dann nicht mehr lesen.
