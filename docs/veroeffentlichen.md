# Eine Version veröffentlichen

Veröffentlicht wird nur über Tags: `vX.Y.Z` für die Engine samt Laravel-Integration, `client-vX.Y.Z` für die beiden npm-Pakete.
Beide zeigen auf denselben Commit des Versions-Branches. Beispiel für 4.1.1:

## Vorher

- Der Release-PR ist in `v4` gemergt, «CI passed» ist grün. Ein Merge der letzten Funktion genügt nicht.
- Das Datum im `CHANGELOG.md` stimmt, `[Unreleased]` ist leer.
- Der Text der Release-Seite ist der Abschnitt aus dem CHANGELOG. Ansehen: `scripts/version.sh notes 4.1.1`.

## Tags setzen

```bash
git fetch origin --tags
git switch --detach origin/v4

scripts/version.sh bereit 4.1.1 \
  && git tag -a v4.1.1 -m "v4.1.1" \
  && git tag -a client-v4.1.1 -m "client-v4.1.1" \
  && git push origin v4.1.1 \
  && git push origin client-v4.1.1
```

`bereit` prüft, ob alle Versionsangaben im Code und der CHANGELOG zur Nummer passen, der Commit in `v4` liegt und die Tags noch
frei sind. Passt etwas nicht, steht es in der Ausgabe, und es entsteht kein Tag. Meist fehlt dann der Merge des Release-PR.

Mehr ist nicht nötig, auch kein Token: Der Rest läuft in GitHub Actions. Beide Workflows prüfen den Stand zuerst noch einmal und brechen
sonst ab, bevor Release-Seite oder npm-Pakete entstehen. **Für Composer ist der Tag selbst schon die Veröffentlichung:** Die Engine hält nur
`bereit` vor dem Tag auf.

| Tag | Workflow | Ergebnis |
| --- | --- | --- |
| `v4.1.1` | «Release» | Release-Seite mit dem Text aus dem CHANGELOG; Composer findet die Version über den Tag |
| `client-v4.1.1` | «Publish npm» | `@apollo29/workflow-elements` und `@apollo29/workflow-client` in GitHub Packages, Release mit Paketen und Bundles |

## Nachher prüfen

- Beide Workflows sind grün, `v4.1.1` trägt «Latest».
- `npm view @apollo29/workflow-client version` und `npm view @apollo29/workflow-elements version` zeigen 4.1.1.
- In einer App: `composer require apollo29/workflow-engine:^4.1`.

**Vorabversionen** wie `4.2.0-rc1` gehen gleich: Die Nummer steht überall im Code, und der CHANGELOG hat einen Abschnitt
`[4.2.0-rc1]`. Sie werden weder «Latest» noch `latest`. **Patches auf 3.x** kommen aus dem Branch `v3`. GitHub nimmt den
Workflow aus dem getaggten Commit: Bis die Prüfung auch in `v3` liegt, hält dort nichts einen falschen Tag auf.

## Wenn etwas schiefgeht

- **«Passt der Stand zum Tag?» ist rot:** Das Protokoll nennt, was fehlt. Dieser Workflow hat nichts veröffentlicht. Zuerst nachsehen, ob
  der andere Tag schon etwas veröffentlicht hat: Release-Seite und Pakete, siehe «Nachher prüfen».
  - **Es gibt weder Release noch Pakete:** beide Tags löschen, den Fehler über einen PR beheben und die Tags neu setzen.

    ```bash
    git push origin --delete v4.1.1 client-v4.1.1
    git tag -d v4.1.1 client-v4.1.1
    ```

    Nennt das Protokoll nur den Branch, steht der Tag auf dem richtigen Commit, und bloss der Merge fehlt: PR mergen und den Lauf
    wiederholen. Das geht nur, wenn der Commit unverändert in den Branch kommt, also nicht mit Squash oder Rebase.

    Composer kann einen Tag sofort laden, auch ohne Release-Seite: Bestand er länger oder hat ihn jemand benutzt, lieber eine neue
    Patch-Version nehmen.
  - **Etwas ist schon veröffentlicht:** die Tags stehen lassen und eine neue Patch-Version veröffentlichen.
- **«Publish npm» bricht ab:** den Lauf in GitHub Actions wiederholen. Schon veröffentlichte Pakete lässt er stehen.
- **Fehler in der Version:** einen veröffentlichten Tag nie verschieben oder löschen, sondern eine neue Patch-Version
  veröffentlichen. Apps haben die alte womöglich schon geladen.
