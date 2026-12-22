# 24. Durchläufe auf ein anderes Subjekt umhängen

Status: akzeptiert (2026-12-22, 4.1, #105).

## Kontext

Führt die Host-App doppelte Datensätze zusammen, zeigen Durchläufe auf ein Subjekt, das es nicht mehr gibt. Bisher half
nur ein Schreiben direkt in `wf_instance`.

## Entscheid

- **Ein Aufruf:** `SubjectMover::move()`, in Laravel `php artisan wrkflw:move-subject`. Er gibt die Anzahl zurück und darf in
  einer Transaktion der Host-App laufen.
- **Freiwilliger Port** `SubjectMoverInterface` für die Ablage der Durchläufe. Fehlt er, scheitert der Aufruf, bevor sich
  etwas ändert.
- **Geändert werden nur Typ und ID des Subjekts**, bei laufenden, beendeten und geleerten Durchläufen. Definition, Version,
  Schritt, Kontext, Fristen und auch `updated_at` bleiben, denn daran hängt die Lease des Hintergrundlaufs.
- **Kein Eintrag im Verlauf.** Das Protokoll dazu führt die Host-App.
- **Gleichzeitige Durchläufe:** Umgehängt wird einzeln, bis ein Durchgang nichts mehr findet. `saveInstance()` ändert das
  Subjekt eines gespeicherten Durchlaufs nie, und ein Unter-Ablauf erbt es seit ADR 23 aus der gespeicherten Zeile des
  Eltern-Ablaufs.

- **Nicht gleichzeitig mit `erase()` desselben Subjekts und nicht gegenläufig.** `erase()` sieht nicht, was vor seinem Beginn
  schon umgehängt war, und könnte es im Bericht nur zufällig nennen. Darum steht es im Leitfaden, nicht im Bericht.

## Folgen

- Unter-Abläufe mit demselben Subjekt gehen mit, solche mit einem anderen bleiben.
- Löschen über das neue Subjekt (ADR 23) erfasst auch, was vom alten kam. Geleerte Durchläufe gehen darum mit.
- Die Wartefrist eines Triggers bleibt beim alten Subjekt. Sie gehört zum Trigger, und für das neue kann schon eine eigene
  laufen.
- Kopien der alten ID, die ein Ablauf als Eingabe führt, kennt die Engine nicht als solche.
