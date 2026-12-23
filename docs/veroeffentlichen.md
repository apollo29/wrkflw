# Eine Version veröffentlichen

Veröffentlicht wird nur über Tags: `vX.Y.Z` für die Engine samt Laravel-Integration, `client-vX.Y.Z` für die beiden npm-Pakete.
Beide zeigen auf denselben Commit des Versions-Branches. Beispiel für 4.1.0:

## Vorher

- Der Release-PR ist in `v4` gemergt, «CI passed» ist grün.
- Das Datum im `CHANGELOG.md` stimmt, `[Unreleased]` ist leer.
- Der Text der Release-Seite ist der Abschnitt aus dem CHANGELOG. Ansehen: `scripts/version.sh notes 4.1.0`.

## Tags setzen

```bash
git fetch origin --tags
git switch --detach origin/v4
grep "ENGINE =" backend/src/Version.php        # muss 4.1.0 zeigen
scripts/version.sh npm-tag 4.1.0               # muss «latest» zeigen

git tag -a v4.1.0 -m "v4.1.0"
git tag -a client-v4.1.0 -m "client-v4.1.0"
git push origin v4.1.0
git push origin client-v4.1.0
```

Mehr ist nicht nötig, auch kein Token: Der Rest läuft in GitHub Actions.

| Tag | Workflow | Ergebnis |
| --- | --- | --- |
| `v4.1.0` | «Release» | Release-Seite mit dem Text aus dem CHANGELOG; Composer findet die Version über den Tag |
| `client-v4.1.0` | «Publish npm» | `@apollo29/workflow-elements` und `@apollo29/workflow-client` in GitHub Packages, Release mit Paketen und Bundles |

## Nachher prüfen

- Beide Workflows sind grün, `v4.1.0` trägt «Latest».
- `npm view @apollo29/workflow-client version` und `npm view @apollo29/workflow-elements version` zeigen 4.1.0.
- In einer App: `composer require apollo29/workflow-engine:^4.1`.

## Wenn etwas schiefgeht

- **«Publish npm» bricht ab:** den Lauf in GitHub Actions wiederholen. Schon veröffentlichte Pakete lässt er stehen.
- **Fehler in der Version:** einen veröffentlichten Tag nie verschieben oder löschen, sondern eine neue Patch-Version
  veröffentlichen. Apps haben die alte womöglich schon geladen.
