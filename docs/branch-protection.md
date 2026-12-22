# Branch-Schutz und CI-Budget

Die CI (`.github/workflows/ci.yml`) entscheidet über einen kleinen Job «Scope» (`tools/ci-scope.sh`,
getestet durch `tests/ci-scope-test.sh`), was bei welchem Ereignis läuft. GitHub rundet jeden Job auf
eine volle Minute auf; deshalb gibt es nur drei Arbeits-Jobs (Issue #53): **Backend** (Matrix),
**Frontend** (Build, Vitest, Mock-E2E und Abnahme gegen das echte Backend mit einer
Playwright-Installation) und **CI passed**.

| Scope      | Wann                                                   | Was läuft                                                                |
|------------|--------------------------------------------------------|--------------------------------------------------------------------------|
| `docs`     | PR ändert nur `docs/` (ausser `docs/openapi.yaml` und `docs/schema/`) und `*.md` im Wurzelverzeichnis | nichts ausser «CI passed»                         |
| `fast`     | Entwurfs-PR                                            | CS, PHPStan, Tests mit PHP 8.4 / Symfony 8, Frontend-Build               |
| `full`     | PR «ready for review»                                  | Backend: die **tiefste** (PHP 8.4, Symfony 7.4 prefer-lowest, MariaDB 11.4) und die **höchste** Kombination (PHP 8.5, Symfony 8, MySQL 8.4); in der tiefsten zusätzlich «Kern ohne Slim» (mit Datenbank), in der höchsten eine frische Laravel-13-App samt Abnahme ohne JavaScript. In beiden die Tests des Laravel-Pakets. Frontend nur bei Änderungen an `frontend/`, `docs/openapi.yaml` oder `docs/schema/`: Build, Vitest, Mock-E2E nur im Desktop-Viewport. Abnahme gegen das echte Backend und im Browser in einer frischen Laravel-App, wenn Engine oder Frontend betroffen sind; ein PR nur an `laravel/` bekommt beide nicht |
| `full`     | nächtlich (bei neuen Commits), manuell                 | **volle Matrix** mit allen 5 Kombinationen (PHP 8.4/8.5 × Symfony 7.4/8 auf MariaDB 11.4 plus PHP 8.5 / Symfony 8 auf MySQL 8.4) und alle Frontend-Prüfungen, Mock-E2E auch im schmalen Viewport (`schmal`) |
| `packages` | Push auf `main`/`v*`-Branch oder Tag (nach Squash-Merge) | nur Frontend-Build (der PR war vorher voll geprüft)                     |
| `skip`     | nächtlich ohne neue Commits seit dem letzten grünen Lauf | nichts                                                                 |

Backend-Jobs laufen nur bei Änderungen an `backend/`, `laravel/`, `composer.*`, `tools/`, `tests/`, `scripts/`,
`docs/openapi.yaml`, `docs/schema/` oder der CI; Frontend-Jobs nur bei `frontend/`,
`docs/openapi.yaml`, `docs/schema/` oder der CI. Ändert ein PR vom Backend nur `laravel/`, entfallen die Prüfungen der
Engine und die Abnahme gegen das echte Backend.
Eine Kombination nur der vollen Matrix (zum Beispiel PHP 8.4 mit Symfony 8) fällt deshalb erst in der
Nacht auf; die beiden Randkombinationen fangen auf dem PR die meisten Fehler ab.

## Empfehlung für den Branch-Schutz (setzt der Eigentümer)

Für `main` und jeden `v*`-Release-Branch (heute `v3` und `v4`):

- **Pflicht-Check: nur «CI passed».** Er sammelt alle Jobs, schlägt bei `failure`, `cancelled` und bei
  unbekanntem Scope fehl. Im Entwurfs-Scope heisst er «CI passed (draft scope)» und erfüllt den
  Pflicht-Check deshalb nicht.
- Pull Request vor dem Merge verlangen; Branch muss aktuell sein («Require branches to be up to date»).
- **Lineare Historie** verlangen.
- **Squash-Merge** erlauben, andere Merge-Arten abschalten.
- Direkte Pushes verbieten (ausser für Admins, falls nötig).

Einzelne Jobs (Backend, Frontend, …) gehören **nicht** in die Pflicht-Checks: bei `docs`, `fast` und
`packages` laufen sie bewusst nicht.
