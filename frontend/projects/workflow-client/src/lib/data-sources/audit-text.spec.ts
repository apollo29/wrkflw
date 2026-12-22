import { TestBed } from '@angular/core/testing';
import { WfI18n } from '../i18n/i18n';
import { type AuditTranslate, auditText } from './audit-text';

describe('auditText', () => {
  it('writes audit lines in plain text', () => {
    TestBed.configureTestingModule({});
    const i18n = TestBed.inject(WfI18n);
    const t: AuditTranslate = (key, params) => i18n.tDynamic(key, params);
    const now = Date.parse('2026-11-05T12:00:00Z');
    const entry = (action: string, at: string, detail = {}) => ({
      at,
      actor: { id: 'x', name: 'Ben' },
      action,
      objectType: 'connection',
      objectId: 'a',
      detail,
    });
    expect(auditText(t, entry('connection.secret_replaced', '2026-11-03T11:00:00Z'), now)).toBe(
      'Zugangsdaten ersetzt von Ben · vor 2 Tag(en)',
    );
    expect(auditText(t, entry('trigger.created', '2026-11-05T09:30:00Z'), now)).toBe(
      'Angelegt von Ben · vor 2 Std.',
    );
    expect(auditText(t, entry('model.checked', '2026-11-05T11:50:00Z'), now)).toBe(
      'Aktion «model.checked» von Ben · vor 10 Min.',
    );
  });
});
