import { describe, expect, it } from 'vitest';
import { formatRequestId, validateSubmission, type FormField } from '@shared/forms';

const f = (key: string, type: FormField['type'], required = true, options: FormField['options'] = []): FormField => ({
  id: key, form_id: 'f', key, type, label_mn: key, label_en: key, help_mn: null, help_en: null, required, options, sort_order: 0, max_length: null,
});

describe('validateSubmission', () => {
  const fields = [
    f('name', 'short_text'), f('email', 'email'), f('sid', 'student_id'), f('day', 'date'),
    f('kind', 'select', true, [{ value: 'a', label_mn: 'A', label_en: 'A' }]), f('ok', 'consent'), f('note', 'long_text', false),
  ];
  it('accepts valid input', () => {
    expect(validateSubmission(fields, { name: 'Бат', email: 'bat@ufe.edu.mn', sid: 'B231940001', day: '2026-12-10', kind: 'a', ok: true })).toEqual({});
  });
  it('reports errors', () => {
    expect(validateSubmission(fields, { name: ' ', email: 'x@', sid: '1', day: '2026-13-45', kind: 'z', ok: false })).toEqual({
      name: 'required', email: 'invalid_email', sid: 'invalid_student_id', day: 'invalid_date', kind: 'invalid_option', ok: 'consent_required',
    });
  });
  it('formats request ids', () => {
    expect(formatRequestId(2026, 1)).toBe('ISMD-2026-0001');
  });
});
