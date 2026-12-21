# Branch-Schutz und CI-Budget

Die CI (`.github/workflows/ci.yml`) entscheidet über einen kleinen Job «Scope» (`tools/ci-scope.sh`,
getestet durch `tests/ci-scope-test.sh`), was bei welchem Ereignis läuft:

| Scope      | Wann                                                   | Was läuft                                                                |
|------------|--------------------------------------------------------|--------------------------------------------------------------------------|
| `docs`     | PR ändert nur `docs/` und `*.md` im Wurzelverzeichnis  | nichts ausser «CI passed»                                                |
| `fast`     | Entwurfs-PR                                            | CS, PHPStan, Tests mit PHP 8.4 / Symfony 8, Frontend-Build               |
| `full`     | PR «ready for review», nächtlich, manuell              | Matrix PHP 8.4/8.5 × Symfony 7.4 (prefer-lowest)/8.x auf MariaDB 11.4 plus PHP 8.4 / Symfony 8 auf MySQL 8.4, alle Frontend-Prüfungen, E2E, Laravel-13-Installationstest |
| `packages` | Push auf `main`/`v*`-Branch oder Tag (nach Squash-Merge) | nur Frontend-Build (der PR war vorher voll geprüft)                     |
| `skip`     | nächtlich ohne neue Commits seit dem letzten grünen Lauf | nichts                                                                 |

Backend-Jobs laufen nur bei Änderungen an `backend/`, `composer.*`, `tools/`, `tests/`, `scripts/` oder
der CI; Frontend-Jobs nur bei `frontend/` oder der CI.

## Empfehlung für den Branch-Schutz (setzt der Eigentümer)

Für `main` und jeden `v*`-Release-Branch (heute `v3`):

- **Pflicht-Check: nur «CI passed».** Er sammelt alle Jobs, schlägt bei `failure`, `cancelled` und bei
  unbekanntem Scope fehl. Im Entwurfs-Scope heisst er «CI passed (draft scope)» und erfüllt den
  Pflicht-Check deshalb nicht.
- Pull Request vor dem Merge verlangen; Branch muss aktuell sein («Require branches to be up to date»).
- **Lineare Historie** verlangen.
- **Squash-Merge** erlauben, andere Merge-Arten abschalten.
- Direkte Pushes verbieten (ausser für Admins, falls nötig).

Einzelne Jobs (Backend, Frontend, …) gehören **nicht** in die Pflicht-Checks: bei `docs`, `fast` und
`packages` laufen sie bewusst nicht.
