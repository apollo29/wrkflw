# 28. Die Host-App gibt dem Editor vor, was er anbietet

Status: akzeptiert (2026-12-23, 4.1, #109).

## Kontext

Der Editor zeigte alle Karten, auch wenn die Host-App eine Aktion gar nicht anbot; erst die Prüfung lehnte sie ab. Rollen und
Einstellungen einer Aktion waren Freitext, ein Tippfehler fiel erst im Betrieb auf. Und wer die Freigabe einer neuen
Version selbst regelt, konnte das Feld «Status» nicht loswerden.

## Entscheid

- **Der Katalog `/actions` bestimmt die Karten.** Keine zweite Liste: Was nicht registriert ist, bietet der Editor nicht an.
  `ActionRegistry::remove()` und in Laravel `disabled_actions` schalten Eingebautes ab. Solange der Katalog fehlt, etwa
  nach einem Netzfehler, zeigt der Editor alles.
- **Vorhandenes bleibt lesbar.** Schritt, Wert oder Rolle, die es nicht mehr gibt, stehen weiter da, mit Hinweis. Nur die
  fehlende Aktion verhindert «Aktiv»: Sie liesse den Durchlauf sicher scheitern. Bei Werten und Rollen weiss das nur die
  Host-App.
- **Rollen über einen eigenen freiwilligen Port** (`RoleCatalogInterface`, `GET /roles`) statt am
  `ApproverResolverInterface`: Dieser kennt nur die Rollen einer Person, und bestehende Umsetzungen blieben sonst stehen.
- **«Nur Entwürfe» setzt der Server durch** (`ApiServices::$draftsOnly`) und meldet es unter `/capabilities`; der Editor
  richtet sich danach. Eine Einstellung nur im Browser wäre keine Regel. Den Weg zum Veröffentlichen baut die Host-App.
- **«Nur ansehen» ist reine Anzeige** (`readonly`). Wer etwas ändern darf, entscheidet wie bisher der Guard.

## Folgen

- `/capabilities` nennt `roles` und `draftsOnly`; ältere Clients übergehen sie. Der neue Editor kommt auch mit einer älteren
  Engine aus: Dann gilt, was bisher galt.
- Eigene Guards mit einer Liste erlaubter Routen müssen `GET /roles` aufnehmen, sobald die Host-App Rollen liefert.
