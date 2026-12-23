# 26. Schritt mit mehreren gleichzeitig offenen Aufgaben

Status: akzeptiert (2026-12-23, 4.1, #107).

## Kontext

Ein Durchlauf steht immer an genau einem Schritt. Mehrere Stellen, die unabhängig voneinander etwas erledigen, liessen sich nur
nacheinander abbilden. Parallele Zweige würden Kontext, Wiederholung, Fortsetzen und Editor grundlegend ändern.

## Entscheid

- **Neue Schrittart `tasks` statt paralleler Zweige.** Der Durchlauf bleibt an einem Schritt und wartet dort auf eine Liste von
  Aufgaben. Nach der letzten geht er über die gewöhnlichen Übergänge weiter, ohne Ereignis.
- **Eigene Tabelle `wf_task`**, alle Aufgaben entstehen zusammen beim Erreichen des Schritts. Der eindeutige Schlüssel
  `(instance_id, round, task_key)` verhindert doppelte.
- **Runden.** Jedes Erreichen eines Aufgaben-Schritts zählt eine Runde weiter, fortlaufend je Durchlauf. Der Stand «1 von 3» zählt
  nur die neueste, frühere bleiben als Nachweis.
- **Erledigen unter der Sperre des Durchlaufs**, wie ein Entscheid (ADR 18). Wer die letzte Aufgabe erledigt, schreibt den
  Übergang in derselben Transaktion; die Schritte danach laufen ausserhalb.
- **Sperren über die IDs.** In einer Transaktion des Hosts müssen die Aufgaben sperrend gelesen werden. Eine Suche über
  `instance_id` sperrt in InnoDB auch Lücken und führt zu Deadlocks zwischen fremden Durchläufen; darum zuerst die IDs, dann die
  Zeilen über den Primärschlüssel.
- **Rollen aus demselben Port wie Freigaben**, aber ohne Vier-Augen-Prinzip: Eine Aufgabe ist Arbeit, kein Entscheid.
- **Ausnahme nur durch die Host-App:** `TaskSupervisorInterface` erlaubt etwa einer Verwaltung, ohne die Rolle zu erledigen. Das
  Admin-Recht allein genügt nicht, und Freigaben bleiben davon unberührt.
- **Kommentar freiwillig**, höchstens 2000 Zeichen, verschlüsselt (ADR 22) und beim Löschen geleert (ADR 23). Er steht nur an der
  Aufgabe, nie im Protokoll.
- **Person und Kommentar in der API nur für Admins.** Über den PHP-Port bekommt die Host-App alles.
- **Titel ohne Platzhalter,** damit keine Eingaben lesbar in `wf_task` stehen.
- **Kein Rückgängig in 4.1.** Nach der letzten Aufgabe liesse es sich nicht mehr einlösen.
- **Alles freiwillig:** `TaskGate` ist das letzte Argument der Engine. Fehlt es, fehlen Routen und Fähigkeit.

## Folgen

- Neue Migration `4.1.0-003-task`; bestehende Tabellen ändern sich nicht.
- `StepType`, `ValidationCode` und `HistoryKind` haben neue Werte; ein `match` ohne `default` im Host muss sie kennen.
- Wer `ActorEraser` und `SubjectEraser` selbst baut, gibt die Ablage der Aufgaben mit. Die Engine kann es nicht merken, wenn sie fehlt.
- 4.0 kann Definitionen mit dieser Schrittart nicht lesen.
- «Meine Aufgaben» als Web Component und Erinnerungen gehören nicht dazu.
