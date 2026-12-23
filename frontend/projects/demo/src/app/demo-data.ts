/** Beispieldaten der Demo nach Abschnitt 9.13 (Antrag prüfen). */
export const DEMO_DEFINITIONS: Record<string, unknown>[] = [
  {
    id: 'antrag-pruefung',
    name: 'Antrag prüfen',
    startStep: 'daten_laden',
    inputs: [{ name: 'antrag_id', label: 'Antrag', required: true, beispiel: 'A-1024' }],
    steps: {
      daten_laden: {
        type: 'automatic',
        action: 'check_data',
        config: {
          entity: 'antrag',
          id: '{{antrag_id}}',
          field: 'status',
          fields: ['betrag', 'mail'],
          as: 'antrag',
        },
        transitions: [{ to: 'pruefen', when: "context['antrag_betrag'] > 1000" }, { to: 'warten' }],
      },
      pruefen: {
        type: 'interactive',
        ui: {
          title: 'Antrag prüfen',
          description: 'Bitte den Antrag prüfen.',
          template: 'antrag-info',
          fields: [
            { name: 'antrag_betrag', label: 'Betrag', type: 'display' },
            { name: 'bemerkung', label: 'Bemerkung', type: 'text' },
            { name: 'geprueft', label: 'Unterlagen vollständig', type: 'boolean' },
            { name: 'beleg', label: 'Beleg', type: 'file', handler: 'pdf_max_5mb' },
          ],
        },
        transitions: [
          { to: 'zusammenfassung', event: 'submit', label: 'Freigeben' },
          { to: 'abgelehnt', event: 'ablehnen', label: 'Ablehnen' },
        ],
      },
      zusammenfassung: {
        type: 'interactive',
        ui: {
          title: 'Zusammenfassung',
          description: 'Bitte die Angaben bestätigen.',
          back: true,
          fields: [
            { name: 'bemerkung', label: 'Bemerkung', type: 'display' },
            { name: 'geprueft', label: 'Unterlagen vollständig', type: 'display' },
          ],
        },
        transitions: [{ to: 'speichern', event: 'submit', label: 'Bestätigen' }],
      },
      abgelehnt: {
        type: 'automatic',
        action: 'send_email',
        config: { to: '{{antrag_mail}}', subject: 'Ihr Antrag {{antrag_id}} wurde abgelehnt' },
        transitions: [],
      },
      warten: { type: 'timer', delaySeconds: 3600, transitions: [{ to: 'speichern' }] },
      speichern: {
        type: 'automatic',
        action: 'write_data',
        config: {
          entity: 'antrag',
          id: '{{antrag_id}}',
          values: { status: 'freigegeben', geprueft_am: '{{now}}' },
          as: 'written',
        },
        transitions: [{ to: 'bestaetigung' }],
      },
      bestaetigung: {
        type: 'automatic',
        action: 'send_email',
        config: {
          to: '{{antrag_mail}}',
          templateId: 'antrag-ok',
        },
        transitions: [{ to: 'abschluss' }],
      },
      abschluss: {
        type: 'automatic',
        action: 'start_workflow',
        config: { workflowId: 'archivierung', inputs: { aktenzeichen: '{{antrag_id}}' } },
        transitions: [],
      },
    },
  },
  {
    id: 'mahnung',
    name: 'Mahnung',
    draft: true,
    startStep: 'erinnern',
    steps: {
      erinnern: { type: 'timer', delaySeconds: 604800, transitions: [{ to: 'mail' }] },
      mail: {
        type: 'automatic',
        action: 'send_email',
        config: { to: '{{mail}}', subject: 'Erinnerung' },
        transitions: [],
      },
    },
  },
  {
    id: 'archivierung',
    name: 'Archivierung',
    startStep: 'ablegen',
    inputs: [{ name: 'aktenzeichen', label: 'Aktenzeichen', required: true, beispiel: 'A-1024' }],
    steps: {
      ablegen: {
        type: 'automatic',
        action: 'send_email',
        config: { to: 'archiv@example.org', subject: 'Archiv {{aktenzeichen}}' },
        transitions: [],
      },
    },
  },
  {
    // Bestätigungscode (ADR 13). In der Demo geht keine Mail hinaus; der Code ist 123456.
    id: 'bestaetigung',
    name: 'Bestätigung per Code',
    startStep: 'code_anfordern',
    steps: {
      code_anfordern: {
        type: 'interactive',
        action: 'otp_request',
        actionOn: ['senden'],
        config: { entity: 'antrag', field: 'mail', emailField: 'mail' },
        ui: {
          title: 'Bestätigung',
          description:
            'Falls die Angabe stimmt, schicken wir einen Code an die hinterlegte E-Mail-Adresse.',
          fields: [{ name: 'otpIdentifier', label: 'E-Mail-Adresse', type: 'text' }],
        },
        transitions: [{ to: 'code_pruefen', event: 'senden', label: 'Code senden' }],
      },
      code_pruefen: {
        type: 'interactive',
        action: 'otp_verify',
        actionOn: ['bestaetigen'],
        config: { as: 'antrag', fields: ['status'] },
        ui: {
          title: 'Code eingeben',
          description: 'Bitte den Code aus der E-Mail eingeben (in der Demo: 123456).',
          fields: [{ name: 'otpCode', label: 'Code', type: 'text' }],
        },
        transitions: [
          { to: 'bestaetigt', event: 'bestaetigen', label: 'Bestätigen' },
          { to: 'code_anfordern', event: 'neu', label: 'Neuen Code anfordern' },
        ],
      },
      bestaetigt: {
        type: 'automatic',
        action: 'send_email',
        config: { to: 'team@example.org', subject: 'Antrag {{antrag}} bestätigt' },
        transitions: [],
      },
    },
  },
  {
    // Schritt «API-Aufruf» (ADR 14): Payload nach dem Schema des Endpunkts. Leere optionale
    // Angaben (Strasse, Telefon) fehlen im Payload.
    id: 'kontakt-anlegen',
    name: 'Kontakt im CRM anlegen',
    startStep: 'erfassen',
    inputs: [{ name: 'kundeId', label: 'Kunde', required: true, beispiel: 'K-77' }],
    steps: {
      erfassen: {
        type: 'interactive',
        ui: {
          title: 'Neuer Kontakt',
          fields: [
            { name: 'vorname', label: 'Vorname', type: 'text', required: true },
            { name: 'nachname', label: 'Nachname', type: 'text', required: true },
            { name: 'email', label: 'E-Mail', type: 'text', required: true },
            { name: 'strasse', label: 'Strasse', type: 'text' },
            { name: 'ort', label: 'Ort', type: 'text', required: true },
            { name: 'mobil', label: 'Mobil', type: 'text' },
            { name: 'geburtsdatum', label: 'Geburtsdatum', type: 'date' },
            { name: 'kinder', label: 'Anzahl Kinder', type: 'number' },
            {
              name: 'sprache',
              label: 'Sprache',
              type: 'select',
              options: [
                { value: 'de', label: 'Deutsch' },
                { value: 'fr', label: 'Französisch' },
              ],
            },
          ],
        },
        transitions: [{ to: 'anlegen', event: 'submit', label: 'Anlegen' }],
      },
      anlegen: {
        type: 'automatic',
        action: 'api_call',
        config: {
          endpoint: 'kontakt_anlegen',
          as: 'crm',
          params: { kundeId: '{{kundeId}}' },
          payload: {
            vorname: '{{vorname}}',
            nachname: '{{nachname}}',
            email: '{{email}}',
            newsletter: { value: false },
            adresse: { strasse: '{{strasse}}', ort: '{{ort}}' },
            telefone: { items: [{ nummer: '{{mobil}}' }] },
          },
        },
        transitions: [{ to: 'bestaetigen', when: "context['crmOk'] == true" }, { to: 'fehler' }],
      },
      bestaetigen: {
        type: 'automatic',
        action: 'send_email',
        config: { to: '{{email}}', subject: 'Kontakt {{crm_nummer}} angelegt' },
        transitions: [],
      },
      fehler: {
        type: 'automatic',
        action: 'send_email',
        config: { to: 'team@example.org', subject: 'CRM-Fehler ({{crmStatus}})' },
        transitions: [],
      },
    },
  },
];

export const DEMO_ACTIONS = [
  {
    key: 'send_email',
    label: 'E-Mail senden',
    fields: [
      { name: 'templateId', label: 'Vorlage (optional)', type: 'template-ref' },
      { name: 'to', label: 'An', type: 'text' },
      { name: 'from', label: 'Absender (leer = Standard)', type: 'text' },
      { name: 'cc', label: 'CC (mit Komma getrennt)', type: 'text' },
      { name: 'bcc', label: 'BCC (mit Komma getrennt)', type: 'text' },
      { name: 'subject', label: 'Betreff', type: 'text' },
      { name: 'body', label: 'Inhalt (HTML)', type: 'html' },
    ],
  },
  {
    key: 'start_workflow',
    label: 'Workflow starten',
    fields: [
      { name: 'workflowId', label: 'Workflow', type: 'workflow-ref' },
      { name: 'waitForCompletion', label: 'Auf Abschluss warten', type: 'boolean' },
    ],
  },
  { key: 'check_data', label: 'Daten prüfen', fields: [] },
  { key: 'write_data', label: 'Daten schreiben', fields: [] },
  { key: 'otp_request', label: 'Code anfordern', fields: [] },
  { key: 'otp_verify', label: 'Code prüfen', fields: [] },
  { key: 'api_call', label: 'API-Aufruf', fields: [] },
  {
    key: 'notify_slack',
    label: 'Slack benachrichtigen',
    fields: [{ name: 'channel', label: 'Kanal', type: 'text' }],
  },
];

export const DEMO_MODELS = [
  {
    name: 'antrag',
    label: 'Anträge',
    idField: 'id',
    fields: [
      // Wie die Engine: das ID-Feld steht im Katalog (z. B. für den Startkontext der Trigger).
      { name: 'id', label: 'ID', type: 'text', writable: false },
      { name: 'status', label: 'Status', type: 'text', writable: true },
      { name: 'betrag', label: 'Betrag', type: 'number', writable: false },
      { name: 'mail', label: 'E-Mail', type: 'text', writable: false },
      { name: 'geprueft_am', label: 'Geprüft am', type: 'date', writable: true },
    ],
    operations: { load: true, find: true, update: true, create: false },
  },
];

export const DEMO_UPLOAD_HANDLERS = [
  { key: 'pdf_max_5mb', label: 'PDF bis 5 MB', description: 'Nur PDF-Dateien bis 5 MB.' },
];

export const DEMO_TEMPLATES = [
  {
    id: 'antrag-info',
    name: 'Hinweise zum Antrag',
    type: 'page',
    subject: '',
    body: '<p>Antrag <strong>{{antrag_id}}</strong>: Bitte Betrag und Beleg prüfen, bevor du ihn freigibst.</p>',
  },
  {
    id: 'antrag-ok',
    name: 'Antrag bestätigt',
    type: 'email',
    subject: 'Ihr Antrag {{antrag_id}} ist geprüft',
    body:
      '<h2>Antrag bestätigt</h2>' +
      '<p>Guten Tag</p><p>Ihr Antrag <strong>{{antrag_id}}</strong> wurde geprüft und freigegeben.</p>' +
      '<table width="100%" cellpadding="0" cellspacing="0" style="border-collapse:collapse;width:100%"><tbody>' +
      '<tr><th style="border:1px solid #d4d4d9;padding:8px 10px;vertical-align:top;text-align:left;background:#f4f4f5;width:50%">Antrag</th>' +
      '<th style="border:1px solid #d4d4d9;padding:8px 10px;vertical-align:top;text-align:left;background:#f4f4f5;width:50%">Betrag</th></tr>' +
      '<tr><td style="border:1px solid #d4d4d9;padding:8px 10px;vertical-align:top;text-align:left;width:50%">{{antrag_id}}</td>' +
      '<td style="border:1px solid #d4d4d9;padding:8px 10px;vertical-align:top;text-align:left;width:50%">{{antrag_betrag}}</td></tr>' +
      '</tbody></table>' +
      '<p><a href="https://example.org/antraege/{{antrag_id}}" data-type="button">Antrag ansehen</a></p>' +
      '<p>Freundliche Grüsse</p>',
  },
  {
    id: 'eingang',
    name: 'Eingangsbestätigung',
    type: 'email',
    subject: 'Eingang',
    body: '<p>Danke</p>',
  },
];

export interface DemoInstanceSeed {
  readonly id: string;
  readonly version: number;
  readonly status:
    'running' | 'waiting_event' | 'waiting_timer' | 'completed' | 'failed' | 'cancelled';
  readonly step: string;
  readonly subject: string;
  readonly daysAgo: number;
  readonly lastError?: string;
  readonly wakeInHours?: number;
}

/** Durchläufe nach 9.13: v3 mit 8, v1 mit 4 abgeschlossenen; 2 laufen. */
export const DEMO_INSTANCES: DemoInstanceSeed[] = [
  {
    id: 'i-1024',
    version: 3,
    status: 'waiting_event',
    step: 'pruefen',
    subject: 'A-1024',
    daysAgo: 0,
  },
  {
    id: 'i-1023',
    version: 3,
    status: 'waiting_timer',
    step: 'warten',
    subject: 'A-1023',
    daysAgo: 0,
    wakeInHours: 20,
  },
  {
    id: 'i-1022',
    version: 3,
    status: 'failed',
    step: 'bestaetigung',
    subject: 'A-1022',
    daysAgo: 1,
    lastError: 'Mailversand: Zeitüberschreitung nach 3 Versuchen.',
  },
  { id: 'i-1021', version: 3, status: 'cancelled', step: 'pruefen', subject: 'A-1021', daysAgo: 2 },
  {
    id: 'i-1020',
    version: 3,
    status: 'completed',
    step: 'abschluss',
    subject: 'A-1020',
    daysAgo: 3,
  },
  {
    id: 'i-1019',
    version: 3,
    status: 'completed',
    step: 'abschluss',
    subject: 'A-1019',
    daysAgo: 4,
  },
  {
    id: 'i-1018',
    version: 3,
    status: 'completed',
    step: 'abschluss',
    subject: 'A-1018',
    daysAgo: 5,
  },
  {
    id: 'i-1017',
    version: 3,
    status: 'completed',
    step: 'abschluss',
    subject: 'A-1017',
    daysAgo: 6,
  },
  {
    id: 'i-0904',
    version: 1,
    status: 'completed',
    step: 'abschluss',
    subject: 'A-0904',
    daysAgo: 40,
  },
  {
    id: 'i-0903',
    version: 1,
    status: 'completed',
    step: 'abschluss',
    subject: 'A-0903',
    daysAgo: 41,
  },
  {
    id: 'i-0902',
    version: 1,
    status: 'completed',
    step: 'abschluss',
    subject: 'A-0902',
    daysAgo: 42,
  },
  {
    id: 'i-0901',
    version: 1,
    status: 'completed',
    step: 'abschluss',
    subject: 'A-0901',
    daysAgo: 43,
  },
];
