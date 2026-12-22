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

Ausserhalb der Tabellen `wf_*` verschlüsselt die Engine nichts: Fehlertexte im Log der App, Mails in der Queue und
Daten, die ein Ablauf in eigene Tabellen der App schreibt.

### Vor dem Einschalten

1. **Schlüssel sichern**, getrennt von der Datenbank. Ohne ihn sind die Inhalte verloren.
2. **Eigene Abfragen prüfen:** SQL auf `context`, `detail`, `last_error` oder `comment` sieht nur noch
   verschlüsselten Text. Über die Engine und ihre API kommt alles wie bisher.
3. **Überall gleichzeitig einschalten:** Web, Scheduler und Queue brauchen denselben Stand und Schlüssel.
4. **Bestand:** Alte Durchläufe bleiben lesbar. Verschlüsselt wird ein Durchlauf, wenn die Engine ihn das nächste
   Mal speichert. Beendete Durchläufe und alte Einträge in Verlauf, Freigaben und Protokoll bleiben unverschlüsselt.

### Schlüssel wechseln

Den alten Schlüssel weiter zum Lesen angeben, in Laravel in `APP_PREVIOUS_KEYS`. **Er muss dort bleiben:**
`wrkflw:rotate-secrets` verschlüsselt nur die Zugangsdaten der Datenquellen neu, nicht die Inhalte der Durchläufe.

### Wenn sich etwas nicht entschlüsseln lässt

Die Engine wirft `ContentCipherException` mit dem Ort, etwa «Durchlauf 4f1c…», ohne den Wert. Der Durchlauf bleibt,
wie er ist. Der Hintergrundlauf meldet ihn als Fehler (`workflow.advance_failed`) und arbeitet die übrigen ab; die
Übersicht zeigt anstelle des Fehlertexts einen Hinweis. Stimmt der Schlüssel wieder, läuft er von selbst weiter.

Dasselbe passiert, wenn die Verschlüsselung wieder ausgeschaltet wird: Verschlüsselte Durchläufe lassen sich dann
nicht mehr lesen.
