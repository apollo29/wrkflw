/** Texte des Editors; Angular-Client und `<wf-editor>` teilen sie. */
export const MESSAGES_EDITOR_DE = {
  // Schritt-Arten
  'step.kind.automatic': 'Automatisch',
  'step.kind.interactive': 'Interaktiv',
  'step.kind.timer': 'Timer',
  'step.kind.workflow': 'Workflow',
  'step.kind.data-check': 'Datencheck',
  'step.kind.data-write': 'Daten schreiben',
  'step.kind.api-call': 'API-Aufruf',
  'step.kind.automatic.description': 'Läuft im Hintergrund und führt eine Aktion aus.',
  'step.kind.interactive.description': 'Hält an und zeigt dem Benutzer eine Seite.',
  'step.kind.timer.description': 'Wartet eine festgelegte Zeit.',
  'step.kind.workflow.description': 'Stösst einen anderen Workflow an.',
  'step.kind.data-check.description': 'Liest einen Wert aus einer Tabelle.',
  'step.kind.data-write.description': 'Ändert Werte in einer Tabelle.',
  'step.kind.api-call.description': 'Ruft einen Endpunkt einer REST-Verbindung auf.',
  'step.kind.otp-request': 'Code anfordern',
  'step.kind.otp-verify': 'Code prüfen',
  'step.kind.otp-request.description':
    'Bestätigung per E-Mail-Code: legt «Code anfordern» und «Code prüfen» an.',
  'step.kind.otp-verify.description': 'Prüft den Code, der per E-Mail kam.',

  // Editor: Kopfleiste
  'editor.id': 'Workflow-ID',
  'editor.id.placeholder': 'workflow-id',
  'editor.name': 'Anzeigename',
  'editor.version.title': 'Gespeicherte Fassung',
  'editor.version.new': 'neu',
  'editor.status.label': 'Status beim nächsten Speichern',
  'editor.status.active.hint':
    'Aktiv: Speichern erzeugt eine neue Version, neue Durchläufe nutzen sie.',
  'editor.status.draft.hint':
    'Entwurf: wird nicht gestartet. Eine aktive Version bleibt daneben in Betrieb.',
  'editor.status.inactive.hint':
    'Inaktiv: schaltet den Workflow aus, auch seine früheren aktiven Versionen.',
  'editor.status.inactive.hint.draft':
    'Inaktiv: schaltet den Workflow aus, auch die aktive v{version}. Gespeichert wird der Inhalt dieses Entwurfs, nicht jener von v{version}.',
  'editor.state.active': 'Neue Durchläufe nutzen diese Version.',
  'editor.state.activeIs': 'Aktiv ist v{version}: Damit starten neue Durchläufe.',
  'editor.state.off': 'Keine Version ist aktiv, der Workflow lässt sich nicht starten.',
  'editor.view.label': 'Ansicht',
  'editor.view.visual': 'Visuell',
  'editor.view.json': 'JSON',
  'editor.readOnly': 'Ältere Version – schreibgeschützt.',
  'editor.state.readOnlyActive':
    'Aktive Version – schreibgeschützt. Bearbeitet wird der neuere Entwurf.',
  'editor.loading': 'Wird geladen …',

  // Editor: Meldungen (E-38, 9.10)
  'editor.message.saved': 'Gespeichert: {id} v{version} ({status}).',
  'editor.message.idMissing': 'Bitte eine ID für den Workflow angeben.',
  'editor.message.jsonInvalid': 'Ungültiges JSON.',
  'editor.message.jsonInvalidSwitch': 'Ungültiges JSON – bitte korrigieren.',
  'editor.issues.title': '{n} Schritt(e) brauchen Aufmerksamkeit',
  'editor.issues.titleOne': '1 Schritt braucht Aufmerksamkeit',
  'editor.issues.general': 'Ablauf',
  'editor.issues.activeBlocked':
    'Mit Status «Aktiv» kann erst gespeichert werden, wenn alle Hinweise behoben sind. Als Entwurf lässt sich der Stand sichern.',

  // Editor: Ablauf-Vorschau
  'editor.flow.title': 'Ablauf',
  'editor.flow.label': 'Ablauf-Vorschau',
  'editor.flow.collapse': 'Einklappen',
  'editor.flow.expand': 'Ausklappen',
  'editor.flow.empty': 'noch keine Schritte',
  'editor.flow.else': 'Sonst',
  'editor.flow.merge': 'Zusammenführung',
  'editor.flow.button': 'Knopf «{label}»',
  'editor.flow.unreachable': 'Nicht erreichbar',

  // Editor: Seitenspalte
  'editor.side.label': 'Ablauf-Einstellungen',
  'editor.steps.title': 'Schritte',
  'editor.steps.add': '+ Schritt',
  'editor.steps.delete': '{name} löschen',
  'editor.steps.start': 'Start',
  'editor.steps.unreachable': 'vom Start aus nicht erreichbar',
  'editor.step.deleted': 'Schritt «{name}» gelöscht.',
  'editor.startStep': 'Start-Schritt',
  'editor.inputs.title': 'Startkontext',
  'editor.inputs.add': '+ Angabe',
  'editor.inputs.name': 'Name',
  'editor.inputs.required': 'Pflicht',
  'editor.inputs.label': 'Label',
  'editor.inputs.example': 'Beispiel',
  'editor.inputs.remove': 'Angabe {name} entfernen',
  'editor.inputs.empty': 'Keine Angaben: Beim Start wird nichts geprüft.',
  'editor.vars.title': 'Kontext-Variablen',
  'editor.vars.empty':
    'Noch keine. Sie entstehen aus dem Startkontext, aus Eingabefeldern und aus Datencheck-Schritten.',
  'editor.vars.origin.input': 'Startkontext',
  'editor.vars.origin.data-check': 'Datencheck «{step}»',
  'editor.vars.origin.data-write': 'Schreib-Schritt «{step}»',
  'editor.vars.origin.otp': 'Bestätigungscode «{step}»',
  'editor.vars.origin.workflow': 'Workflow-Schritt «{step}»',
  'editor.vars.origin.api-call': 'API-Aufruf «{step}»',
  'editor.vars.origin.field': 'Eingabe in «{step}»',

  // Editor: Schritt
  'editor.detail.empty.title': 'Kein Schritt ausgewählt',
  'editor.detail.empty.text': 'Wähle links einen Schritt oder füge unten einen hinzu.',
  'editor.step.name': 'Schrittname',
  'editor.step.nameHint':
    'Name im Ablauf: {name} · Umbenennen zieht Übergänge und Start-Schritt mit.',
  'editor.step.nameHintStart':
    'Name im Ablauf: {name} · Start-Schritt · Umbenennen zieht Übergänge mit.',
  'editor.step.nameError.empty': 'Bitte einen Namen angeben.',
  'editor.step.nameError.invalid': 'Nur Buchstaben, Ziffern, _ und -, ohne Leerzeichen.',
  'editor.step.nameError.duplicate': 'Diesen Namen hat schon ein anderer Schritt.',
  'editor.step.kind': 'Schritt-Art',
  'editor.step.public': 'Auf der öffentlichen Seite',
  'editor.step.public.default': 'Standard — nur Eingabe-Schritte',
  'editor.step.public.show': 'Anzeigen',
  'editor.step.public.hide': 'Ausblenden',
  'editor.step.template': 'Seitenvorlage (optional)',
  'editor.step.template.none': '— keine —',
  'editor.step.template.hint': 'Mit Vorlage erscheint ihr Inhalt oberhalb der Felder.',
  'editor.step.title': 'Überschrift',
  'editor.step.titlePublic': 'Überschrift (auf der öffentlichen Seite)',
  'editor.step.description': 'Beschreibung',
  'editor.step.sensitive': 'Heikle Felder freigeben (optional)',
  'editor.step.sensitive.hint':
    'Kontext-Schlüssel, mit Komma getrennt — etwa «p_iban, p_ahv_nummer». Ohne Freigabe bleiben heikle Werte auf der öffentlichen Seite leer, auch wenn die Seitenvorlage einen Platzhalter darauf hat. Gilt nur für diesen Schritt.',
  'editor.step.back': 'Ein Schritt zurück erlaubt',
  'editor.step.back.hint':
    'Führt zum zuletzt besuchten interaktiven Schritt. Bereits Geschehenes, etwa eine versendete Mail, wird nicht rückgängig gemacht.',
  'editor.step.issues': 'Hinweise zu diesem Schritt',

  // Eingabefelder
  'editor.fields.title': 'Eingabefelder',
  'editor.fields.add': '+ Feld',
  'editor.fields.name': 'Name',
  'editor.fields.label': 'Label',
  'editor.fields.type': 'Typ',
  'editor.fields.remove': 'Feld {name} entfernen',
  'editor.fields.type.text': 'Text',
  'editor.fields.type.boolean': 'Ja/Nein',
  'editor.fields.type.file': 'Datei',
  'editor.fields.type.display': 'Nur anzeigen',
  'editor.fields.display.hint': 'Zeigt den Kontextwert {{{name}}} und nimmt keine Eingabe an.',
  'editor.fields.handler': 'Prüfung',
  'editor.fields.handler.none': '— Prüfung wählen —',
  'editor.fields.handler.missing': 'Ohne Prüfung wird jede hochgeladene Datei abgelehnt.',
  'editor.fields.handler.empty': 'Die Host-App bietet keine Datei-Prüfungen an.',
  'editor.fields.new.label': 'Feld',
  'editor.fields.required': 'Pflichtfeld',
  'editor.fields.required.hint.boolean': 'Ohne Haken geht es nicht weiter.',
  'editor.fields.required.hint': 'Leer geht es nicht weiter.',

  // Aktion, Timer, Workflow
  'editor.action': 'Aktion',
  'editor.action.none': '— Aktion wählen —',
  'editor.action.empty': 'Keine Aktionen verfügbar.',
  'editor.action.templateInline': '— eigenes (inline) —',
  'editor.action.templateOverrides': 'Die Vorlage überschreibt Betreff und Inhalt beim Versand.',
  'editor.action.yes': 'Ja',
  'editor.timer.wait': 'Wartezeit',
  'editor.timer.unit': 'Einheit',
  'editor.timer.minutes': 'Minuten',
  'editor.timer.hours': 'Stunden',
  'editor.timer.days': 'Tage',
  'editor.workflow.target': 'Workflow',
  'editor.workflow.none': '— Workflow wählen —',
  'editor.workflow.wait': 'Auf Abschluss warten',
  'editor.workflow.inputs': 'Startkontext',
  'editor.workflow.inputs.none':
    'Dieser Ablauf verlangt keinen Startkontext. Er erhält den ganzen öffentlichen Kontext.',
  'editor.workflow.inputs.hint':
    'Der Ablauf erhält den ganzen öffentlichen Kontext; hier zugeordnete Werte gehen vor.',
  'editor.workflow.inputs.required': 'Pflicht',
  'editor.workflow.inputs.unset': '— nicht zugeordnet —',
  'editor.workflow.inputs.custom': 'Eigener Wert …',
  'editor.workflow.inputs.customPlaceholder': 'Wert oder Text mit {{platzhalter}}',
  'editor.workflow.inputs.inherited': 'Wird aus {{{name}}} übernommen.',
  'editor.workflow.inputs.missing': 'Pflichtfeld: bitte zuordnen.',

  // Schritt «API-Aufruf» (ADR 14)
  'editor.api.endpoint': 'Endpunkt',
  'editor.api.endpoint.none': 'Endpunkt wählen …',
  'editor.api.endpoint.empty':
    'Noch keine Endpunkte. Ein Admin legt sie unter «Datenquellen» → «Endpunkte» an.',
  'editor.api.endpoint.info': '{method} {path} · {connection}',
  'editor.api.endpoint.unknown': 'Den Endpunkt «{name}» gibt es nicht (mehr).',
  'editor.api.params': 'Pfad-Parameter',
  'editor.api.query': 'Query-Parameter',
  'editor.api.query.hint': 'Leere Werte werden nicht angehängt.',
  'editor.api.query.add': '+ Parameter',
  'editor.api.query.key': 'Name',
  'editor.api.query.remove': 'Parameter entfernen',
  'editor.api.payload': 'Payload',
  'editor.api.payload.none': 'Dieser Endpunkt sendet keinen Payload.',
  'editor.api.payload.hint':
    'Leere optionale Felder, Objekte und Listen werden nicht gesendet. Pflichtfelder sind markiert.',
  'editor.api.required': 'Pflicht',
  'editor.api.unset': '— nicht zugeordnet —',
  'editor.api.custom': 'Eigener Wert …',
  'editor.api.customPlaceholder': 'Wert oder Text mit {{platzhalter}}',
  'editor.api.missing': 'Pflichtfeld: bitte zuordnen.',
  'editor.api.array.fixed': 'Feste Einträge',
  'editor.api.array.each': 'Aus Liste',
  'editor.api.array.whole': 'Ganze Variable',
  'editor.api.array.mode': 'Belegung der Liste {name}',
  'editor.api.array.source': 'Liste aus dem Kontext',
  'editor.api.array.entry': 'Eintrag {n}',
  'editor.api.array.add': '+ Eintrag',
  'editor.api.array.remove': 'Eintrag entfernen',
  'editor.api.array.itemHint': 'Je Element: {{item}} oder {{item.feld}}.',
  'editor.api.array.element': 'Je Element',
  'editor.api.preview': 'Vorschau des Payloads',
  'editor.api.preview.hint':
    'Werte als Platzhalter; was zur Laufzeit leer ist, fällt weg. Bei «Aus Liste» steht ein Element.',
  'editor.api.as': 'Ergebnis-Variable',
  'editor.api.asHint': 'Ergebnis in {vars}.',
  'editor.api.unknownFields': 'Zugeordnet, aber nicht im Schema (wird nicht gesendet): {paths}.',
  'editor.workflow.wait.hint':
    'Ohne Häkchen läuft dieser Ablauf sofort weiter; mit Häkchen wartet er auf das Ergebnis.',

  // Datencheck und Daten schreiben
  'editor.data.table': 'Tabelle',
  'editor.data.table.none': '— Tabelle wählen —',
  'editor.data.table.writeHint': 'Nur Tabellen, die die Host-App zum Schreiben freigegeben hat.',
  'editor.data.table.empty': 'Die Host-App hat keine Tabellen freigegeben.',
  'editor.data.id': 'Datensatz-ID (z. B. {{antrag_id}})',
  'editor.data.field': 'Feld',
  'editor.data.field.none': '— Feld wählen —',
  'editor.data.fields': 'Weitere Felder (nur anzeigen)',
  'editor.data.fields.first': 'Erst eine Tabelle wählen.',
  'editor.data.fields.hint': 'Im Kontext als {vars}.',
  'editor.data.as': 'Ergebnis-Variable',
  'editor.data.check.asHint':
    'Ergibt {{{as}}} und {{{as}}Found}, damit der Ablauf auch auf «nicht gefunden» verzweigen kann.',
  'editor.data.write.values': 'Zu schreibende Felder',
  'editor.data.write.value': 'Wert',
  'editor.data.write.valuePlaceholder': 'Wert, {{platzhalter}} oder {{now}}',
  'editor.data.write.conditional': 'nur unter einer Bedingung',
  'editor.data.write.when': 'Nur wenn',
  'editor.data.write.else': 'Sonst',
  'editor.data.write.elsePlaceholder': 'leer lassen = Spalte unverändert',
  'editor.data.write.elseHint':
    "Leer lassen heisst: Die Spalte bleibt, wie sie ist. Um sie auf leer zu setzen, einen leeren Wert ausdrücklich eintragen, etwa ''.",
  'editor.data.write.timeHint':
    'Zeitwerte: {{now}} Datum, {{now.datetime}} Zeitpunkt, {{now.year}} Jahr. Geschrieben wird immer genau ein Datensatz.',
  'editor.data.write.create': 'Datensatz anlegen, wenn es ihn noch nicht gibt',
  'editor.data.write.createHint':
    'Ohne Häkchen ändert der Schritt nur einen bestehenden Datensatz. Mit Häkchen legt er ihn an, falls er fehlt.',
  'editor.data.write.asHint':
    'Ergibt {{{as}}} und {{{as}}Count}. «Nichts geschrieben» ist ein Ergebnis, kein Fehler.',

  // Bestätigungscode (ADR 13)
  'editor.otp.table.hint': 'In dieser Tabelle wird die Eingabe gesucht.',
  'editor.otp.field': 'Suchfeld',
  'editor.otp.field.hint': 'Wird mit der Eingabe verglichen, z. B. E-Mail oder Mitgliedernummer.',
  'editor.otp.emailField': 'E-Mail-Feld',
  'editor.otp.emailField.hint': 'An diese Adresse geht der Code.',
  'editor.otp.inputLabel': 'Beschriftung des Eingabefelds',
  'editor.otp.template': 'E-Mail-Vorlage',
  'editor.otp.template.none': '— Standardtext —',
  'editor.otp.template.hint':
    'In der Vorlage steht der Code als {{otpCode}}, die Gültigkeit als {{otpMinutes}}.',
  'editor.otp.minutes': 'Gültigkeit (Minuten)',
  'editor.otp.neutral':
    'Gibt es keinen passenden Datensatz, geht keine Mail hinaus; die Person sieht trotzdem die Code-Eingabe. So lässt sich nicht ausprobieren, welche Angaben es gibt.',
  'editor.otp.verify.request': 'Prüft den Code aus «{name}».',
  'editor.otp.verify.noRequest': 'Im Ablauf fehlt ein Schritt «Code anfordern».',
  'editor.otp.verify.asHint':
    'Ergibt {{{as}}} (ID des Datensatzes) und {{{as}}Verified}. Die weiteren Felder erscheinen als {vars}.',
  'editor.otp.attempts': 'Versuche je Code',
  'otp.default.requestTitle': 'Bestätigung',
  'otp.default.requestDescription':
    'Falls die Angabe stimmt, schicken wir einen Code an die hinterlegte E-Mail-Adresse.',
  'otp.default.identifierLabel': 'E-Mail-Adresse',
  'otp.default.sendLabel': 'Code senden',
  'otp.default.verifyTitle': 'Code eingeben',
  'otp.default.verifyDescription': 'Bitte den Code aus der E-Mail eingeben.',
  'otp.default.codeLabel': 'Code',
  'otp.default.confirmLabel': 'Bestätigen',
  'otp.default.renewLabel': 'Neuen Code anfordern',

  // Übergänge
  'editor.transitions.titleInteractive': 'Übergänge — was passiert nach dem Absenden?',
  'editor.transitions.title': 'Übergänge — was passiert danach?',
  'editor.transitions.add': '+ Übergang',
  'editor.transitions.id': 'übergang_{n}',
  'editor.transitions.hint': 'Es gilt der erste Übergang, dessen Bedingung zutrifft.',
  'editor.transitions.hintInteractive':
    'Es gilt der erste Übergang, dessen Bedingung zutrifft. Jedes Ereignis erscheint als Knopf.',
  'editor.transitions.empty': 'Noch keine Übergänge – ohne Übergang endet der Ablauf hier.',
  'editor.transitions.on': 'bei',
  'editor.transitions.event': 'Ereignis',
  'editor.transitions.button': 'Knopf',
  'editor.transitions.skipRequired': 'ohne Pflichtprüfung',
  'editor.transitions.skipRequired.title':
    'Dieser Knopf geht auch mit leeren Pflichtfeldern weiter, etwa «Abbrechen».',
  'editor.transitions.elseGoto': 'Sonst → gehe zu',
  'editor.transitions.goto': '→ gehe zu',
  'editor.transitions.target': 'Ziel',
  'editor.transitions.target.none': '— Ziel wählen —',
  'editor.transitions.unconditional': 'bedingungslos',
  'editor.transitions.addCondition': 'Bedingung…',
  'editor.transitions.remove': 'Übergang entfernen',
  'editor.transitions.mode': 'Eingabeart der Bedingung',
  'editor.transitions.mode.assistant': 'Assistent',
  'editor.transitions.mode.raw': 'Erweitert',
  'editor.transitions.if': 'Wenn',
  'editor.transitions.field': 'Feld',
  'editor.transitions.op': 'Vergleich',
  'editor.transitions.value': 'Wert',
  'editor.transitions.expression': 'Ausdruck',
  'editor.transitions.valueHint':
    'Zahlen gelten als Zahl, «ja», «wahr», «true» als wahr, alles andere als Text.',
  'editor.transitions.preview': 'So sieht die Person den Schritt:',
  'editor.transitions.op.==': 'ist',
  'editor.transitions.op.!=': 'ist nicht',
  'editor.transitions.op.>': 'größer als',
  'editor.transitions.op.<': 'kleiner als',
  'editor.transitions.op.>=': 'größer/gleich',
  'editor.transitions.op.<=': 'kleiner/gleich',

  // Schritt hinzufügen
  'editor.add.title': 'Schritt hinzufügen',
  'editor.add.otp': 'Bestätigungscode',

  // JSON-Ansicht
  'editor.json.label': 'Definition',
  'editor.json.hint':
    'Änderungen im JSON werden erst nach der Übernahme in die visuelle Ansicht wirksam. «Speichern» speichert hier den Text.',
  'editor.json.apply': 'Zur visuellen Ansicht übernehmen',

  // Lokale Prüfung (local-checks.ts)
  'validation.id_missing': 'Bitte eine ID für den Workflow angeben.',
  'validation.start_step_missing': 'Der Start-Schritt fehlt.',
  'validation.target_unknown': 'Ein Übergang zeigt auf einen Schritt, den es nicht gibt.',
  'validation.interactive_without_event':
    'Ein interaktiver Schritt braucht mindestens einen Übergang mit Knopf.',
  'validation.action_missing': 'Keine Aktion gewählt.',
  'validation.action_unknown': 'Diese Aktion ist nicht verfügbar.',
  'validation.file_without_handler': 'Ein Datei-Feld hat keine Prüfung.',
  'validation.otp_table_missing': 'Keine Tabelle gewählt.',
  'validation.otp_field_missing': 'Suchfeld oder E-Mail-Feld fehlt.',
  'validation.otp_request_missing': 'Im Ablauf fehlt ein Schritt «Code anfordern».',
  'validation.api_endpoint_missing': 'Kein oder ein unbekannter Endpunkt gewählt.',
  'validation.api_param_missing': 'Ein Pfad-Parameter hat keinen Wert.',
  'validation.api_required_unmapped': 'Ein Pflichtfeld des Payloads ist nicht zugeordnet.',
  'validation.api_unknown_field': 'Zugeordnete Felder, die das Schema nicht kennt.',
  'validation.workflow_input_missing':
    'Ein Pflichtfeld des Startkontexts ist weder zugeordnet noch als Variable vorhanden.',

  // Seit 4.0: neuer Workflow, fremde Änderungen, Freigaben, heikle Felder
  'editor.newTitle': 'Neuer Workflow',
  'editor.message.idTaken': 'Die ID «{id}» ist schon vergeben.',
  'editor.message.stale':
    'Nicht gespeichert: Jemand hat den Workflow inzwischen geändert. Seine Fassung zeigt die Seite nach dem Neuladen.',
  'editor.stale.title': 'Workflow inzwischen geändert',
  'editor.stale.text':
    'Jemand hat diesen Workflow geändert, seit du ihn geöffnet hast. Speicherst du trotzdem, gilt deine Fassung statt der anderen. Brichst du ab, bleibt deine hier offen.',
  'editor.stale.overwrite': 'Trotzdem speichern',
  'editor.discard': 'Entwurf verwerfen',
  'editor.discard.title': 'Entwurf v{version} verwerfen?',
  'editor.discard.text.active':
    'Der Entwurf und alles, was noch nicht gespeichert ist, gehen verloren. Neue Durchläufe starten weiterhin mit v{active}.',
  'editor.discard.text.off':
    'Der Entwurf und alles, was noch nicht gespeichert ist, gehen verloren. Der Workflow bleibt ausgeschaltet.',
  'editor.discard.done': 'Entwurf v{version} verworfen. Offen ist jetzt v{current}.',
  'editor.discard.gone': 'Entwurf v{version} ist schon verworfen. Offen ist jetzt v{current}.',
  'editor.discard.stale':
    'Nicht verworfen: Jemand hat den Workflow inzwischen geändert. Seine Fassung zeigt die Seite nach dem Neuladen.',
  'editor.catalogs.failed':
    'Einige Auswahllisten liessen sich nicht laden. Gespeicherte Angaben bleiben erhalten.',

  'step.kind.approval': 'Freigabe',
  'step.kind.approval.description': 'Wartet, bis eine Person mit der Rolle entscheidet.',
  'editor.approval.role': 'Rolle',
  'editor.approval.role.hint':
    'Wer sie hat, entscheidet. Ein Formular muss vorangehen; Ablehnen beendet den Ablauf.',
  'editor.approval.dueDays': 'Frist in Tagen (optional)',
  'editor.approval.dueDays.hint': 'Ab der Anfrage, 0 bis 365. Sie sortiert die Liste.',

  'editor.order.up': '{name} nach oben',
  'editor.order.down': '{name} nach unten',
  'editor.order.field': 'Feld {name}',
  'editor.order.transition': 'Übergang {n}',

  'editor.fields.sensitive': 'Heikles Feld',
  'editor.fields.sensitive.hint': 'Die API gibt den Wert nicht aus.',
  'editor.fields.options': 'Beschriftungen: {list}',
  'editor.fields.options.hint':
    'Sie benennen gespeicherte Werte und ergeben keine Auswahlliste. Ändern in der JSON-Ansicht.',
  'editor.fields.options.position':
    'Ein einfacher Text beschriftet die Zahl seiner Position, der erste die 0. Für andere Werte braucht es «value» und «label».',
  'editor.timer.until': 'Wartet bis «{until}». Eine Wartezeit ersetzt diesen Ausdruck.',
  'editor.html.failed':
    'Der HTML-Editor liess sich nicht laden (wf-templates.js). Der Quelltext lässt sich trotzdem bearbeiten.',
} as const;
