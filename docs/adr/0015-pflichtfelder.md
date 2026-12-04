# 15. Pflichtfelder an interaktiven Schritten

Status: akzeptiert (2026-12-04, 3.6.0)

## Kontext

Ein Schritt mit einer Checkbox («Ich habe die Bedingungen gelesen») soll erst weitergehen,
wenn sie angehakt ist. Bis 3.5 ging das nur über eine Bedingung am Übergang. Traf sie
nicht zu, fand die Engine keinen Übergang und liess den Schritt stillschweigend stehen: die
Person drückte einen Knopf, und nichts geschah, ohne Hinweis warum.

## Entscheid

**`required: true` am Feld** in `ui.fields`. Nur genau `true` zählt. Die Engine prüft beim
Ereignis, nachdem die (gefilterten, ADR 6) Eingaben im Kontext sind und **bevor** eine
Aktion des Schritts läuft (ADR 13). Geprüft wird der Kontext, nicht nur die Nutzlast: eine
vorher hochgeladene Datei zählt.

- `boolean`: angehakt heisst `=== true`. Ein String «true» ist kein Haken.
- `file`: ein nicht-leerer Wert im Kontext.
- übrige Typen: ein String mit Inhalt oder ein Wert, der nicht `null` ist.
- `display` und interne Schlüssel sind nie Pflicht.

**Ablehnen wie in ADR 13.** Fehlt etwas, speichert die Engine den Kontext, lässt den
Schritt stehen und wirft `InputRejectedException` mit Feld → Meldung («Bitte bestätigen.»,
«Bitte eine Datei hochladen.», «Bitte ausfüllen.»). Die API antwortet 422
`input_rejected`; der Runner zeigt die Meldung am Feld. Das abgelehnte Ereignis gilt als
nicht angewendet (Idempotenz). Im Verlauf steht ein Eintrag `event` mit `rejected`
(Feldnamen, keine Werte).

**`skipRequired: true` am Übergang** nimmt ein Ereignis aus, etwa «Abbrechen». Geprüft
wird nicht, wenn jeder Übergang des Ereignisses `skipRequired` trägt. Ohne Ereignis ist
`skipRequired` ein Fehler in der Definition. «Zurück» (F-56) läuft über einen eigenen Weg
und ist nicht betroffen.

## Folgen

- Kein neuer Port, keine neue Form der HTTP-API: `required` liegt im ohnehin freien `ui`,
  die Ablehnung nutzt die bestehende 422-Antwort. Deshalb eine Nebenversion (3.6.0).
- Die Meldungen sind deutsche Festtexte der Engine, wie die des Bestätigungscodes.
- Host-Apps mit eigener Oberfläche (etwa einer öffentlichen Seite) müssen die Meldung auch
  an Checkbox und Datei-Feld zeigen, nicht nur an Textfeldern.
