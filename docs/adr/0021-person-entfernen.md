# 21. Eine Person aus der Engine entfernen

Status: akzeptiert (2026-12-22, 4.0, #46).

## Kontext

Löscht oder anonymisiert die Host-App eine Person, bleiben Angaben in den Tabellen der Engine zurück.
Seit 4.0 merkt sie sich auch, wer einen Durchlauf gestartet hat. Einen Weg, das zu entfernen, gab es nicht.

| Ort | Angabe |
| --- | --- |
| `wf_instance.context` | `__startedBy` (wer gestartet hat), `__submittedBy` (wer eingereicht hat) |
| `wf_approval`, `wf_task` (ab 4.1, ADR 26) | `actor_id`, `actor_name`, `comment` |
| `wf_history.detail` | `actorId` bei Entscheiden |
| `wf_audit` | `actor_id`, `actor_name`, Kopie des Kommentars in `detail` |

## Entscheid

- **Ein Aufruf:** `WorkflowEngine\Privacy\ActorEraser::forget($actorId)`, in Laravel `php artisan wrkflw:forget`.
- **Ein Port je Ablage:** `ActorEraserInterface`. Fehlt er einer eigenen Ablage des Hosts, scheitert der
  Aufruf, bevor sich etwas ändert.
- **`__startedBy` entfällt.** Der Durchlauf gehört danach niemandem; ohne eigene Regel ist er gesperrt.
- **Sonst ersetzt ein zufälliges Pseudonym die ID**, je Aufruf überall dasselbe, und «Gelöschte Person» den
  Namen, auch an getroffenen Freigaben. So bleibt sichtbar, dass jemand eingereicht und entschieden hat. Ein
  Hash der ID wäre kein Ersatz: Wer die IDs kennt, rechnet ihn nach.
- **Kommentare bleiben**, ausser der Aufruf verlangt es anders. Sie gehören oft zum Entscheid.
- **Der Bericht nennt nur Anzahlen.** Auch Fehler der Datenbank nennen weder ID noch Name.

### Gleichzeitige Durchläufe

- Der Kontext ändert sich je Durchlauf in einer kurzen Transaktion unter der Sperre der Engine (ADR 18), der Rest
  in Portionen. Eine einzige Transaktion über alles hielte bei vielen Durchläufen zu lange Sperren. Bricht
  der Aufruf ab, startet man ihn neu.
- Die Engine liest einen Durchlauf vor einer langsamen Aktion und speichert ihn danach. Vor dem Speichern
  übernimmt sie darum die Personen aus dem gespeicherten Stand.
- Der Aufruf wiederholt sich, bis ein Durchgang nichts mehr findet: Ein endender Unter-Ablauf gibt seine
  Einreichenden an den Eltern-Ablauf weiter.

## Folgen

- Der Host sperrt zuerst das Konto. Wer noch arbeitet, hinterlässt neue Einträge.
- Kommt dieselbe Person mit einem neuen Konto zurück, erkennt das Vier-Augen-Prinzip sie nicht wieder.
- Die Suche liest alle Durchläufe, denn auf den Kontext gibt es keinen Index. Das ist für einen seltenen
  Aufruf vertretbar.
- Eingaben, Bezug und Freitext kennt die Engine nicht als Angaben zu einer Person; darum kümmert sich der Host.
- Speichert eine neue Stelle eine Person, schlägt `ActorEraserTest` an: Er durchsucht alle Tabellen.
