# Architecture Decision Records

Architekturentscheide als kurze ADRs, eine Datei pro Entscheid, fortlaufend nummeriert.
ADR 1–7 stammen aus 2.x und gelten weiter, soweit ein späterer ADR sie nicht ablöst.

| Nr. | Titel |
| --- | --- |
| 1 | [Ports und Adapter](0001-ports-and-adapters.md) |
| 2 | [Cron und DB-Polling statt Message-Queue](0002-cron-polling-no-queue.md) |
| 3 | [Versionierung, Durchläufe bleiben auf ihrer Version](0003-definition-versioning.md) |
| 4 | [Nebenläufigkeit über `FOR UPDATE SKIP LOCKED`](0004-concurrency-skip-locked.md) (Nachtrag 4.0: Ausweichweg) |
| 5 | [Wiederholung und Idempotenz](0005-retry-and-idempotency.md) |
| 6 | [Grenze für Eingaben von aussen](0006-event-payload-boundary.md) |
| 7 | [Eigene Engine statt einer fremden](0007-eigene-engine-statt-fremder.md) |
| 8 | [Neubau v3 auf eigenem Branch](0008-neubau-v3.md) |
| 9 | [Datenmodelle statt Lese- und Schreib-Ports](0009-datenmodelle.md) |
| 10 | [REST-Datenquellen und Geheimnisse](0010-rest-datenquellen.md) |
| 11 | [HTTP-API v3: Zugriff und Fehler](0011-http-api-zugriff-fehler.md) |
| 12 | [Client-Architektur v3](0012-client-architektur-v3.md) (für 4.x ergänzt durch 19) |
| 13 | [Aktion an interaktiven Schritten, Bestätigungscode](0013-aktion-an-interaktiven-schritten-bestaetigungscode.md) |
| 14 | [Schritt «API-Aufruf» mit JSON-Schema-Payload](0014-api-aufruf-json-schema.md) |
| 15 | [Pflichtfelder an interaktiven Schritten](0015-pflichtfelder.md) |
| 16 | [Kern ohne Slim: REST-API als Adapter, Paketschnitt](0016-kern-ohne-slim-paketschnitt.md) |
| 17 | [Ablage über den Query-Builder von `illuminate/database`](0017-ablage-query-builder.md) (Nachtrag: Präfix, Migrationen im Host) |
| 18 | [Freigaben als Schrittart mit Rolle und Vier-Augen-Prinzip](0018-freigaben.md) |
| 19 | [Client-Architektur 4.x: Web Components, Vertrag der Schritt-UI](0019-client-architektur-v4.md) |
| 20 | [Laravel-Integration im Engine-Paket](0020-laravel-integration.md) |
| 21 | [Eine Person aus der Engine entfernen](0021-person-entfernen.md) |
| 22 | [Inhalte der Durchläufe verschlüsselt ablegen](0022-inhalte-verschluesseln.md) |
| 23 | [Alle Inhalte eines Subjekts löschen](0023-inhalte-eines-subjekts-loeschen.md) |
| 24 | [Durchläufe auf ein anderes Subjekt umhängen](0024-subjekt-umhaengen.md) |
| 25 | [Fehlgeschlagene Durchläufe fortsetzen, stehen gebliebene erkennen](0025-fortsetzen.md) |
| 26 | [Schritt mit mehreren gleichzeitig offenen Aufgaben](0026-aufgaben.md) |
| 27 | [Datum, Zahl und Auswahl: Der Server prüft die Werte](0027-feldarten.md) |
| 28 | [Die Host-App gibt dem Editor vor, was er anbietet](0028-editor-vorgaben.md) |
| 29 | [Eigener Weg nach einer abgelehnten Freigabe](0029-weg-nach-ablehnung.md) |
