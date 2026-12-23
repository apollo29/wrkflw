# 3. Definition-Versionierung mit Pinning laufender Instanzen

Status: akzeptiert; Speicherregel in 3.0 präzisiert, in 4.1 geändert (siehe Nachträge)

## Kontext
Definitionen entwickeln sich weiter. Laufende Instanzen dürfen durch eine neue
Version nicht in einen inkonsistenten Zustand geraten.

## Entscheidung
`wf_definition` ist nach `(id, version)` versioniert und unveränderlich. Eine Instanz
speichert `definition_ver` und wird über `findDefinition(id, version)` stets mit genau
dieser Version ausgeführt. `start()` ohne Version nutzt die neueste **aktive** Version.

## Konsequenzen
- Laufende Instanzen bleiben stabil; neue Versionen betreffen nur neue Instanzen.
- Alte Versionen müssen erhalten bleiben, solange Instanzen darauf laufen.
- Migration laufender Instanzen auf eine neue Version ist bewusst nicht automatisch.

## Nachtrag 3.0 (2026-10-31): Entwurf und Inaktiv

2.x überschrieb beim Speichern als «Entwurf» oder «Inaktiv» immer die aktuelle Fassung
(F-11). Verwies schon ein Durchlauf darauf, bekam dieser eine geänderte Definition
untergeschoben, was diesem ADR widerspricht. Ab 3.0 gilt:

- «Aktiv» erzeugt immer eine neue Version.
- «Entwurf»/«Inaktiv» überschreibt die aktuelle Fassung nur, solange kein Durchlauf auf
  sie verweist. Sonst entsteht eine neue Version im gewählten Status, die alte bleibt
  unverändert.
- Startbar ist ein Ablauf nur, wenn seine neueste Version «Aktiv» ist (wie 2.x).
- Jede Version trägt `updated_at`; ein überschriebener Entwurf zeigt so, wann er zuletzt
  geändert wurde (9.14).

## Nachtrag 4.1 (2026-12-22, #108): Entwurf neben der aktiven Version

Bis 4.0 zählte für einen Start nur die neueste Version. Wer an einem aktiven Ablauf weiterarbeitete
und als Entwurf speicherte, schaltete ihn damit aus. Hatte die aktive Version noch keinen Durchlauf,
war sie sogar überschrieben. Ab 4.1 gilt statt der zweiten und dritten Regel oben:

- **Massgebend** ist die neueste Version, die kein Entwurf ist. Ist sie «Aktiv», starten neue
  Durchläufe damit. Ist sie «Inaktiv», ist der Ablauf aus; keine ältere aktive springt ein.
- «Entwurf» überschreibt nur einen Entwurf, sonst entsteht eine neue Version. Das gilt auch über
  «Inaktiv»: Verschwände diese Version, liefe die aktive darunter wieder an.
- «Inaktiv» überschreibt weiterhin die aktuelle Fassung, auch einen Entwurf, solange kein Durchlauf
  auf sie verweist.
- Die massgebende Version lässt sich nicht entfernen (`VersionDeleteBlock::Current`), auch ohne
  Durchläufe: Beim Löschen einer inaktiven träte sonst dieselbe Folge ein.

Alles, was startet, geht über `findDefinition()` ohne Version: `start()`, `prepareStart()`, Trigger,
`start_workflow` und veröffentlichte Adressen. Laufende Durchläufe bleiben an ihrer Version.
Veröffentlichungen prüfen ihre Startangaben gegen die aktive Version, ohne eine solche gegen die neueste.

**Bestand.** Ein Entwurf über einer aktiven Version hiess bis 4.0 «ausgeschaltet», gewollt oder nicht.
Mit der neuen Regel allein liefen solche Abläufe nach dem Update von selbst wieder an, samt Triggern und
Mails. Die Migration `4.1.0-001-draft-off` setzt darum genau diese Entwürfe auf «Inaktiv». Der Inhalt
bleibt; in Betrieb geht der Ablauf, wenn ihn jemand aktiv speichert. Je Ablauf entsteht ein Log-Eintrag `workflow.draft_switched_off`.

Die Migration darf mehrmals laufen, auch ohne Buchführung. Dafür trägt `wf_definition.active` seit 4.1 nicht
mehr die neueste, sondern die massgebende Version (solange es nur Entwürfe gibt, den ersten). Ein Entwurf
mit `active` = 1 über einer aktiven Version stammt darum immer aus der Zeit vor 4.1; nur solche stellt sie um.

Der Start verlässt sich nicht auf die Migration: Eine aktive Version unter einem Entwurf startet nur, wenn sie
`active` = 1 trägt. So bleibt ein ausgeschalteter Ablauf auch zwischen Update und Migration aus, ebenso nach einem
Zwischenhalt auf 4.0. Die neueste Version startet wie bisher, sobald ihr Status «Aktiv» ist.

**Eigene Ablagen** der Host-App dürfen bei den Regeln von 4.0 bleiben. Welche Version aktiv ist, fragt die API
dort, wo auch der Start fragt (`findDefinition()` ohne Version). Nennt die Ablage keine, ist `activeVersion` `null`.

Erwogen: die neue Regel ohne Migration, mit Hinweis im CHANGELOG. Ein unerwartet gestarteter Ablauf
wiegt schwerer als einer, der aus bleibt wie bisher.

## Nachtrag 4.1 (2026-12-22, #114): Entwurf verwerfen

Ein Entwurf neben einer anderen Version lässt sich verwerfen, solange kein Durchlauf auf ihn verweist.
Prüfen und Entfernen geschehen in einem Zug und nur zum gelesenen Stand (`revision`).

- **Startverhalten:** Es ändert sich nichts. Hat ein Entwurf nach den Regeln von 4.0 die aktive Version darunter
  ausgeschaltet, wird sie beim Verwerfen «Inaktiv»; als neueste Version liefe sie sonst wieder an.
- **Nummer:** Das nächste Speichern vergibt sie neu. Ein Entwurf überschreibt ohnehin immer denselben Platz, und
  starten lässt er sich nicht: Kein Durchlauf, kein Verlauf und keine Herkunft geschriebener Daten
  (`workflow:id@version#…`) nennt ihn. Darum darf auch niemand Durchläufe auf einen Entwurf umhängen.
  Ausnahme, wie beim Überschreiben an Ort: War die Version früher aktiv und sind ihre Durchläufe gelöscht,
  kann ein Protokoll der Host-App sie noch nennen.
- **Nur ein Entwurf, nichts darunter:** Er bleibt. Sonst verschwände der ganze Ablauf, auf den Trigger,
  Veröffentlichungen und Unter-Abläufe zeigen können.
- **Eigene Ablagen:** `DraftDiscardInterface` ist freiwillig. Ohne ihn fehlt der Knopf.

Erwogen: ein gespeicherter Zähler je Ablauf, damit Nummern nie zweimal vorkommen. Er bräuchte eine Migration und
schützte nur Verweise, die es nicht gibt.

## Nachtrag 4.1 (2026-12-22, #115): Ablauf mit allen Versionen löschen

Löschen lässt sich ein ausgeschalteter Ablauf (oder einer, der nur aus Entwürfen besteht), wenn kein Durchlauf
offen ist und nichts mehr auf ihn zeigt. Prüfen und Löschen geschehen in einem Zug, zum gelesenen Stand (`revision`).

- **Beendete Durchläufe und Verlauf bleiben lesbar.** Sie zeigen auf ihre Version, darum bleibt diese stehen,
  gekennzeichnet mit `wf_definition.deleted_at`. Liste, Starts, Auswahl und Verwendungsnachweise kennen sie nicht mehr;
  nur `findDefinition()` und `findJson()` mit genannter Version liefern sie. Alle übrigen Versionen verschwinden.
- **Gleiche ID später:** Die neueste Version bleibt immer als Merker stehen, auch ohne Durchläufe. Ein neuer Ablauf
  beginnt mit der nächsten Nummer, und kein alter Durchlauf zeigt auf neuen Inhalt. Der Merker bleibt auch, wenn die
  alten Durchläufe später gelöscht werden. Einzig ein Ablauf aus lauter Entwürfen ohne Durchlauf verschwindet ganz.
- **Offen** sind laufende, wartende und fehlgeschlagene Durchläufe: Einen fehlgeschlagenen schaut sich noch jemand an.
  Fortsetzen oder abbrechen (ADR 25) gibt das Löschen frei, auch ohne Subjekt.
  Geleerte (ADR 23) gelten als beendet, auch fehlgeschlagene.
- **Verweise:** Trigger der Verwaltung und Veröffentlichungen, auch ausgeschaltete, und Schritte `start_workflow`
  anderer Abläufe (neueste und startende Version, dazu jede mit offenen Durchläufen). Trigger und Starts im Code der
  Host-App kennt die Engine nicht. Zeigt einer ins Leere, steht `workflow.trigger_start_failed` im Log, und die
  übrigen laufen weiter. Dasselbe gilt für einen Verweis, der im selben Moment entsteht.
- **Start gegen Löschen:** Ein Start hält den Ablauf mit einer geteilten Sperre fest (`DefinitionLockInterface`, #113).
  Alle Änderungen sperren die Versionen aufsteigend; so gewinnt genau eines, ohne Verklemmung.
- **Rückschritt auf 4.0:** Gekennzeichnete Versionen stehen auf «Inaktiv» mit `active` = 0. Dort erscheint der Ablauf
  wieder in der Übersicht, startet aber nicht.
- **Eigene Ablagen:** `DefinitionDeleteInterface` ist freiwillig. Ohne ihn fehlt der Knopf.
- **Ohne die Migration `4.1.0-002`** fehlt der Knopf auch, und ein Versuch endet mit dem Grund `not_ready`.

Erwogen: beendete Durchläufe mitlöschen (Verlauf verschwände, oft ein Nachweis) und ein eigener Status «gelöscht»
(4.0 bricht an unbekannten Werten ab).
