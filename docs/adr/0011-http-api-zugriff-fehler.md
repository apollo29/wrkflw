# 11. HTTP-API v3: Zugriff und Fehler

Status: akzeptiert (2026-11-01, Neubau 3.0 Phase 5)

## Kontext

Die API aus 2.x kannte nur einen festen API-Schlüssel und wusste nicht, wer anfragt. Für
die Datenquellen (3.11) braucht es aber zweierlei: ein Admin-Recht (F-133) und die
handelnde Person im Protokoll (F-145). Ausserdem antwortete 2.x fast überall mit
`{error: {code, message}}`, beim Löschen einer Version aber flach, und jeder Controller
übersetzte Ausnahmen auf eigene Art.

## Entscheid

**Zugriff über einen Port.** Die Host-App liefert ein `AccessResolverInterface`. Es
ermittelt aus der Anfrage ein `Access(Actor, admin)` oder `null`. Die `AccessMiddleware`
antwortet bei `null` mit 401 und legt den Zugriff sonst als Request-Attribut ab. Die
Gruppe `/data-sources` verlangt zusätzlich das Admin-Recht (403). Mitgeliefert werden:
- `ApiKeyAccessResolver`: fester Schlüssel aus `WF_API_KEY`, Actor «api» mit Admin-Recht
  (wie 2.x);
- `OpenAccessResolver`: ohne Anmeldung, nur für Entwicklung und Demo.

`ApiFactory::create()` verlangt einen Resolver; eine API ohne Zugriffsregel entsteht nur
ausdrücklich.

**Ein Fehlerformat.** Überall `{error: {code, message, details?}}`. Ein `ErrorMapper`
übersetzt an einer Stelle:

| Ausnahme | Status | `code` |
| --- | --- | --- |
| `NotFoundException`, unbekannte Route | 404 | `not_found` |
| falsche Methode | 405 | `method_not_allowed` |
| `MissingInputException` | 422 | `missing_input`, `details.missing` |
| `InvalidDefinitionException` | 422 | `invalid_definition`, `details.errors` |
| `RequestValidationException`, `DataSourceValidationException` | 422 | `validation_error`, `details.fields` |
| `InvalidStateException` | 409 | `invalid_state` |
| `ConflictException` | 409 | `not_deletable`, `in_use`, `exists` |
| alles andere | 500 | `internal_error`, ohne Einzelheiten |

**Abgleich mit der Dokumentation.** Die Routen stehen als Tabellen in der `ApiFactory`;
ein Test prüft, dass `docs/openapi.yaml` genau diese Routen beschreibt.

**Speichern von Definitionen.** «Aktiv» verlangt eine fehlerfreie Definition. Entwurf und
Inaktiv dürfen Prüffehler enthalten; die Antwort nennt sie (`validation`). So lässt sich
ein halbfertiger Ablauf sichern, starten lässt er sich nicht.

## Folgen

- Die Coach-Admin muss ihren Client an das Fehlerformat anpassen (nur beim Löschen einer
  Version) und `/data-catalog` durch `/data-models` ersetzen (Migrationsleitfaden).
- Wer echte Personen im Protokoll will, schreibt einen Resolver auf die eigene Anmeldung.
- Unbekannte Routen antworten auch ohne Anmeldung mit 404; die Routen sind ohnehin
  dokumentiert.

## Nachtrag 3.1 (2026-11-05): Einhängen in eine bestehende Anwendung

Die Coach-Admin hat eine eigene Slim-Anwendung mit Anmeldung (MSAL) und Rollen je Route
(Admin, Junior, Onboarding). Eine zweite Anwendung neben ihr wäre doppelt verdrahtet.

**Entscheid:** `ApiFactory::mount($gruppe, '/wf', $services, $resolver, $guard)` hängt
dieselben Routentabellen als Gruppe in die Anwendung der Host-App.
- Zugriff, Body-Parsing und Fehlerformat gelten nur in dieser Gruppe
  (`ErrorBoundaryMiddleware`); Fehler der Host-App behandelt weiter die Host-App.
- Der optionale Guard läuft nach dem Zugriff und bekommt den Routen-Schlüssel aus
  `routeList()`, z. B. `POST /instances/{id}/events`, und den `Access`. `false` gibt 403
  `forbidden` im Fehlerformat. Die Datenquellen bleiben zusätzlich Admin-pflichtig.
- `create()` baut weiter eine eigene Anwendung mit denselben Tabellen.

**Folge:** Rollen der Host-App brauchen keinen eigenen Code in der Engine; der Guard bildet
sie auf die Routen ab.

## Nachtrag 4.0 (2026-12-21): Regeln in der Anwendungsschicht

Zugriff, Admin-Bereiche, Guard und Fehlerformat gelten unverändert, liegen aber nicht mehr
in Slim-Middleware, sondern in der framework-freien Anwendungsschicht
(`WorkflowEngine\Api\WorkflowApi`, `ApiError::fromThrowable()`). Der Slim-Adapter
übersetzt nur noch; `AccessMiddleware`, `RequireAdminMiddleware` und
`RouteGuardMiddleware` sind entfallen. Siehe ADR 16.

## Nachtrag 4.0 (2026-12-22): Ohne Guard verlangt die Verwaltung das Admin-Recht (#83)

Bisher waren nur Datenquellen und Veröffentlichungen geschützt. Alles andere stand jeder
angemeldeten Person offen, solange der Host keinen Guard setzte: Abläufe und Vorlagen
ändern, alle Durchläufe auflisten, fremde abbrechen. Wer den Guard vergass, merkte es nicht.

**Entscheid (Eigentümer):** Ohne Guard ist die Verwaltung gesperrt (403 `forbidden`), ausser
für Admins. Offen bleibt, was `Routes::WITHOUT_ADMIN` nennt: starten, an einem Durchlauf
teilnehmen und über Freigaben entscheiden.
- Die Liste nennt das Erlaubte, nicht das Verbotene. Eine neue Route ist gesperrt, bis sie
  jemand einträgt; ein Test hält die Liste fest.
- Eine einzelne Vorlage liefert die API dann nur, wenn es eine Seitenvorlage ist; Vorlagen für
  Mails ergeben 404 wie eine unbekannte.
- Offen ist, was Runner und Freigaben brauchen. Der Verlauf gehört nicht dazu: Er nennt Schritte
  und Beteiligte. Wer ihn Einreichenden zeigen will, gibt ihn über den Guard frei; Name und Kommentar
  eines Entscheids sehen auch dann nur die Berechtigten (ADR 18).
- Setzt der Host einen Guard, entscheidet er allein, wie bisher. Rollen zwischen «Person»
  und «Admin» bleiben so möglich. `ApiFactory::create()` nimmt neu auch einen Guard.
- **Die Engine prüft weiterhin nicht, wem ein Durchlauf gehört; das weiss nur der Host.** Ohne diese Prüfung
  kann jede angemeldete Person, die eine ID kennt, ein fremdes offenes Formular samt heiklen Werten lesen und
  absenden, und jede kann jeden aktiven Ablauf starten. In Laravel übernimmt das die Integration (ADR 20).

**Verworfen:** das Admin-Recht zusätzlich zum Guard verlangen. Hosts mit eigenen Rollen
müssten sonst alle, die Abläufe pflegen, zu vollen Admins machen.
