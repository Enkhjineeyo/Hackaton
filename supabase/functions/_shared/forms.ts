// Shared between the browser (Vite) and Supabase Edge Functions (Deno).
// Keep this file dependency-free so both runtimes can import it.

export type FieldType =
  | 'short_text'
  | 'long_text'
  | 'email'
  | 'phone'
  | 'student_id'
  | 'select'
  | 'radio'
  | 'checkboxes'
  | 'date'
  | 'time'
  | 'file'
  | 'consent'
  | 'info'
  | 'instructor_select'
  | 'guideline_select';

export const FIELD_TYPES: FieldType[] = [
  'short_text', 'long_text', 'email', 'phone', 'student_id', 'select', 'radio',
  'checkboxes', 'date', 'time', 'file', 'consent', 'info', 'instructor_select', 'guideline_select',
];

export type FormKind =
  | 'custom'
  | 'leave'
  | 'meeting'
  | 'internship_guideline'
  | 'competition_guideline'
  | 'general';

export interface FieldOption {
  value: string;
  label_mn: string;
  label_en: string | null;
}

export interface FormField {
  id: string;
  form_id: string;
  key: string; // machine name, e.g. "email", "student_id"
  type: FieldType;
  label_mn: string;
  label_en: string | null;
  help_mn: string | null;
  help_en: string | null;
  required: boolean;
  options: FieldOption[];
  sort_order: number;
  max_length: number | null;
}

export type SubmissionValue = string | string[] | boolean | null;
export type SubmissionValues = Record<string, SubmissionValue>;

export type ValidationError =
  | 'required'
  | 'invalid_email'
  | 'invalid_phone'
  | 'invalid_student_id'
  | 'invalid_date'
  | 'invalid_time'
  | 'invalid_option'
  | 'too_long'
  | 'consent_required';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const PHONE_RE = /^\+?[0-9\s-]{8,15}$/;
// UFE student IDs look like "B231940001"/"b23fa1251"; accept letters+digits, 6-12 chars.
const STUDENT_ID_RE = /^[A-Za-z0-9]{6,12}$/;
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const TIME_RE = /^([01]\d|2[0-3]):[0-5]\d$/;
const DEFAULT_MAX = 2000;

function isEmpty(v: SubmissionValue | undefined): boolean {
  if (v === null || v === undefined || v === false) return true;
  if (Array.isArray(v)) return v.length === 0;
  return typeof v === 'string' && v.trim() === '';
}

/**
 * Validate submitted values against the form definition.
 * Returns a map of field key -> error code (empty object = valid).
 * `dynamicOptions` supplies allowed values for instructor_select / guideline_select.
 */
export function validateSubmission(
  fields: FormField[],
  values: SubmissionValues,
  dynamicOptions: Record<string, string[]> = {},
): Record<string, ValidationError> {
  const errors: Record<string, ValidationError> = {};
  for (const f of fields) {
    if (f.type === 'info') continue;
    const v = values[f.key];
    if (f.type === 'consent') {
      if (f.required && v !== true) errors[f.key] = 'consent_required';
      continue;
    }
    if (isEmpty(v)) {
      if (f.required) errors[f.key] = 'required';
      continue;
    }
    const s = typeof v === 'string' ? v.trim() : '';
    if (typeof v === 'string' && s.length > (f.max_length ?? DEFAULT_MAX)) {
      errors[f.key] = 'too_long';
      continue;
    }
    switch (f.type) {
      case 'email':
        if (!EMAIL_RE.test(s)) errors[f.key] = 'invalid_email';
        break;
      case 'phone':
        if (!PHONE_RE.test(s)) errors[f.key] = 'invalid_phone';
        break;
      case 'student_id':
        if (!STUDENT_ID_RE.test(s)) errors[f.key] = 'invalid_student_id';
        break;
      case 'date':
        if (!DATE_RE.test(s) || Number.isNaN(Date.parse(s))) errors[f.key] = 'invalid_date';
        break;
      case 'time':
        if (!TIME_RE.test(s)) errors[f.key] = 'invalid_time';
        break;
      case 'select':
      case 'radio':
        if (!f.options.some((o) => o.value === s)) errors[f.key] = 'invalid_option';
        break;
      case 'checkboxes':
        if (!Array.isArray(v) || v.some((x) => !f.options.some((o) => o.value === x))) {
          errors[f.key] = 'invalid_option';
        }
        break;
      case 'instructor_select':
      case 'guideline_select': {
        const allowed = dynamicOptions[f.key];
        if (allowed && !allowed.includes(s)) errors[f.key] = 'invalid_option';
        break;
      }
      default:
        if (typeof v !== 'string') errors[f.key] = 'invalid_option';
    }
  }
  return errors;
}

/** Remove values for unknown keys and trim strings. */
export function sanitizeValues(fields: FormField[], values: SubmissionValues): SubmissionValues {
  const out: SubmissionValues = {};
  for (const f of fields) {
    if (f.type === 'info') continue;
    const v = values[f.key];
    if (v === undefined) continue;
    out[f.key] = typeof v === 'string' ? v.trim() : v;
  }
  return out;
}

/** Format: ISMD-2026-0001 */
export function formatRequestId(year: number, seq: number): string {
  return `ISMD-${year}-${String(seq).padStart(4, '0')}`;
}
