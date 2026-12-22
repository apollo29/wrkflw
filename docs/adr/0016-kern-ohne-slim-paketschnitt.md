# 16. Kern ohne Slim: REST-API als Adapter, Paketschnitt

Status: akzeptiert (2026-12-21, 4.0, #42)

## Kontext

Bis 3.x waren `slim/slim` und `slim/psr7` harte Abhängigkeiten des einzigen Pakets
`apollo29/workflow-engine`. In `backend/src/Http` lag neben dem Routing auch Logik: der
Zugriff (`AccessMiddleware`, `RequireAdminMiddleware`, `RouteGuardMiddleware`), die
Prüfung der Eingaben in den Controllern und das Fehlerformat (ADR 11), alles auf PSR-7.

Für 4.0 soll wrkflw auch in Hosts ohne Slim laufen (#47), zuerst in der Coach-Admin auf
Laravel 13 (dort ADR 0008, Variante B). Ein Laravel-Host soll die Engine ohne `slim/*`
installieren und die Endpunkte über eigene Routen anbieten können; ein Slim-Host soll
weiter mit `ApiFactory` auskommen. Der Vertrag (`docs/openapi.yaml`) bleibt gleich, damit
der Angular-Client unverändert weiterläuft.

## Entscheid

### Drei Schichten

1. **Engine** (`Engine`, `Definition`, `Instance`, Ports in `Contracts`, …) wie bisher;
   sie kennt weder die API noch ein Framework (ADR 1).
2. **Anwendungsschicht der API**, neu in `WorkflowEngine\Api`, ohne Framework und ohne
   PSR-7:
   - `Routes`: die Routentabellen (vorher Konstanten der `ApiFactory`), Pfade mit
     Platzhaltern `{id}` in der Schreibweise von Slim und Laravel;
   - `WorkflowApi::handle(string $route, ApiRequest $request): ApiResult|ApiError`, mit
     dem Routen-Schlüssel «METHODE /pfad» aus `routes()`;
   - Eingabe-DTO `ApiRequest` (Zugriff, Pfad-Platzhalter, Query, Body, `Idempotency-Key`)
     mit den Prüfungen der Eingaben (422 `validation_error`);
   - Ergebnis-DTO `ApiResult` (Status, Nutzlast, Header) und Fehlerobjekt `ApiError`
     (`{error: {code, message, details?}}`, ADR 11), samt `ApiError::fromThrowable()` als
     der einen Stelle, die Ausnahmen übersetzt;
   - der Zugriff: 401 ohne `Access`, 403 ohne Admin-Recht unter `/data-sources` und
     `/publications`, danach der optionale Guard der Host-App (ADR 11, Nachtrag 3.1), ohne ihn das
     Admin-Recht für die ganze Verwaltung (ADR 11, Nachtrag 4.0 vom 2026-12-22);
   - je Bereich ein Handler (`Api\Handler\*`), die frühere Logik der Controller.
3. **Adapter**, die nur übersetzen. Mitgeliefert wird der Slim-Adapter in
   `WorkflowEngine\Http`: `ApiFactory::create()` und `::mount()` tragen `routes()` ein;
   je Route übersetzt `RouteAction` PSR-7 → `ApiRequest` → `WorkflowApi` → PSR-7. Dazu
   kommen nur Body-Parsing und die Fehler des Routings (404, 405). Der Port
   `AccessResolverInterface` hängt an PSR-7 und gehört deshalb zum Adapter
   (`WorkflowEngine\Http`); ein Laravel-Host ermittelt den `Access` aus der eigenen
   Anmeldung und gibt ihn im `ApiRequest` mit.

Abhängigkeitsregel: `Api` kennt `Http` nicht; die Engine kennt keine der beiden.
`tools/check-core.sh` prüft das (siehe Folgen).

### Paketschnitt: ein Paket, Slim unter `suggest`

`apollo29/workflow-engine` bleibt **ein** Paket. `slim/slim` und `slim/psr7` stehen nur
noch unter `suggest`; `conflict` hält die Untergrenzen (`slim/slim <4.14`,
`slim/psr7 <1.7`), sodass ein Host, der Slim installiert, keine zu alte Version bekommt.
Wer den Slim-Adapter nutzt, verlangt Slim selbst (`composer require slim/slim slim/psr7`).

Erwogen:

| Variante | Für | Gegen |
| --- | --- | --- |
| **A. Ein Paket, Slim unter `suggest`** (gewählt) | Ein Tag `vX.Y.Z`, eine Version, kein Split-Werkzeug; Coach-Admin installiert den Kern ohne `slim/*`; Slim-Hosts ändern nur ihr `composer.json`; Namensräume bleiben, ein späterer Wechsel zu B bricht nichts | Composer erzwingt Slim für den Adapter nicht: fehlt es, scheitert erst das Laden von `ApiFactory`; Versionsgrenzen nur über `conflict` |
| B. Zwei Pakete: `apollo29/workflow-engine` (Kern) und `apollo29/workflow-engine-slim` | Abhängigkeiten je Paket exakt; Kern und Adapter getrennt versionierbar | Zweites Paket mit Subtree-Split oder zweitem Repository, abgestimmte Tags, mehr CI-Minuten (#49); der Adapter hat rund zehn Dateien; jeder Slim-Host muss ein neues Paket aufnehmen |
| C. Alles wie bisher | Kein Aufwand | Laravel-Hosts müssten Slim mitinstallieren; die Logik bliebe an PSR-7 gebunden (#42 verfehlt) |

A erfüllt das Ziel von #42 mit dem kleinsten Aufwand für Hosts und Releases. B bleibt
möglich: Der Adapter liegt schon vollständig in `WorkflowEngine\Http`. Wechseln würden
wir, wenn ein Adapter eigene Releases braucht oder mehrere Framework-Adapter mit
widersprüchlichen Abhängigkeiten nebeneinander stehen. Ob die Laravel-Integration (#46)
ein eigenes Paket wird, entscheidet #46; sie baut in jedem Fall auf `WorkflowApi` auf.

### Übergang

Damit Slim-Hosts aus 3.x ohne Codeänderung laufen, bleiben bis 5.0 als veraltete
Unterklassen bzw. Unterschnittstellen: `Http\Access`, `Http\ApiServices`,
`Http\DataSources`, `Http\Publications` und `Contracts\AccessResolverInterface`. Die
Kernklassen sind dafür nicht `final`. Entfallen sind die Controller, `AccessMiddleware`,
`RequireAdminMiddleware`, `RouteGuardMiddleware` und die Lesehilfen in `JsonIo`;
`ConflictException` und `RequestValidationException` liegen jetzt in `WorkflowEngine\Api`.

## Folgen

- Der Kern installiert und testet sich ohne `slim/*` und ohne PSR-7:
  `tools/check-core.sh` entfernt Slim aus einer Kopie von `backend/`, prüft, dass ausser
  `src/Http` niemand Slim oder PSR-7 nutzt, und lässt PHPStan (`phpstan-core.neon`) und
  PHPUnit (`phpunit-core.xml`) über den Kern laufen. In der CI läuft das in einer
  Kombination des Backend-Jobs (Scope `fast` und `full`); der Job «Laravel 13» prüft, dass
  das veröffentlichte Paket kein `slim/*` mitbringt.
- Die HTTP-Tests (`tests/Unit/Http`, `tests/Integration/Http`) laufen unverändert gegen
  den Slim-Adapter; die Anwendungsschicht hat eigene Tests ohne Framework
  (`tests/Unit/Api`).
- Ein weiterer Adapter (Laravel, Symfony) ist eine Schleife über `routes()` und eine
  Übersetzung in `ApiRequest`/`ApiResult`, ohne eigene Regeln für Zugriff oder Fehler.
- `api/index.php` und die Demo brauchen Slim; in der Entwicklung steht es unter
  `require-dev`.
- Slim-Hosts müssen `slim/slim` und `slim/psr7` beim Umstieg auf 4.0 selbst verlangen
  (`docs/migration-v4.md`).
