// The submission pipeline, shared by the `submit-request` Edge Function (production)
// and the in-browser dev mode, so both behave identically.
// Steps: check form is open -> validate -> dedupe/rate-limit -> save -> request ID -> emails -> log delivery.

import {
  type FormField, type FormKind, type SubmissionValues, sanitizeValues, validateSubmission,
} from './forms.ts';
import {
  adminNotificationEmail, confirmationEmail, meetingRequestEmail, type EmailContent, type GuidelineLink,
} from './email.ts';

export interface FormRecord {
  id: string;
  kind: FormKind;
  title_mn: string;
  title_en: string | null;
  status: string;
  opens_at: string | null;
  closes_at: string | null;
  max_submissions: number | null;
  send_confirmation: boolean;
  notify_emails: string[];
  success_message_mn: string | null;
  success_message_en: string | null;
}

export interface GuidelineRecord {
  id: string;
  title_mn: string;
  title_en: string | null;
  category: string;
  link: string | null;
}

export interface InstructorRecord {
  id: string;
  full_name_mn: string;
  email: string | null;
}

export type DeliveryStatus = 'sent' | 'failed' | 'not_sent_dev_mode';

export interface SubmissionStore {
  getForm(id: string): Promise<FormRecord | null>;
  getFields(formId: string): Promise<FormField[]>;
  countSubmissions(formId: string): Promise<number>;
  findByIdempotencyKey(key: string): Promise<{ public_id: string } | null>;
  countRecentByEmail(email: string, sinceIso: string): Promise<number>;
  approvedGuidelines(category: string): Promise<GuidelineRecord[]>;
  activeInstructors(): Promise<InstructorRecord[]>;
  createRequest(row: {
    form_id: string; kind: FormKind; student_name: string | null; student_code: string | null; email: string | null;
    data: SubmissionValues; lang: 'mn' | 'en'; idempotency_key: string;
  }): Promise<{ id: string; public_id: string }>;
  sendEmail(to: string, content: EmailContent, requestId: string, template: string): Promise<DeliveryStatus>;
  adminNotifyEmail: string | null;
  adminUrl: string | null;
}

export interface SubmissionInput {
  formId: string;
  values: SubmissionValues;
  lang: 'mn' | 'en';
  idempotencyKey: string;
  now?: Date;
}

export type SubmissionOutcome =
  | { ok: true; publicId: string; email: DeliveryStatus | 'not_requested'; duplicate: boolean; successMessage: { mn: string | null; en: string | null } }
  | { ok: false; code: 'not_found' | 'closed' | 'limit_reached' | 'rate_limited' | 'validation'; fieldErrors?: Record<string, string> };

export const RATE_LIMIT = { windowMinutes: 10, maxPerEmail: 5 };

const str = (v: unknown) => (typeof v === 'string' && v.trim() ? v.trim() : null);

export async function processSubmission(store: SubmissionStore, input: SubmissionInput): Promise<SubmissionOutcome> {
  const now = input.now ?? new Date();
  const form = await store.getForm(input.formId);
  if (!form) return { ok: false, code: 'not_found' };
  const successMessage = { mn: form.success_message_mn, en: form.success_message_en };

  // Duplicate submit (double tap / network retry) returns the original request
  const existing = await store.findByIdempotencyKey(input.idempotencyKey);
  if (existing) return { ok: true, publicId: existing.public_id, email: 'not_requested', duplicate: true, successMessage };

  if (
    form.status !== 'active' ||
    (form.opens_at && new Date(form.opens_at) > now) ||
    (form.closes_at && new Date(form.closes_at) <= now)
  ) return { ok: false, code: 'closed' };
  if (form.max_submissions && (await store.countSubmissions(form.id)) >= form.max_submissions) {
    return { ok: false, code: 'limit_reached' };
  }

  const fields = await store.getFields(form.id);
  const dynamic: Record<string, string[]> = {};
  const guidelineByField: Record<string, GuidelineRecord[]> = {};
  let instructors: InstructorRecord[] = [];
  for (const f of fields) {
    if (f.type === 'instructor_select') {
      instructors = await store.activeInstructors();
      dynamic[f.key] = instructors.map((i) => i.id);
    }
    if (f.type === 'guideline_select') {
      const g = await store.approvedGuidelines(f.options[0]?.value ?? '');
      guidelineByField[f.key] = g;
      dynamic[f.key] = g.map((x) => x.id);
    }
  }
  const values = sanitizeValues(fields, input.values);
  const errors = validateSubmission(fields, values, dynamic);
  if (Object.keys(errors).length) return { ok: false, code: 'validation', fieldErrors: errors };

  const email = str(values.email)?.toLowerCase() ?? null;
  if (email) {
    const since = new Date(now.getTime() - RATE_LIMIT.windowMinutes * 60_000).toISOString();
    if ((await store.countRecentByEmail(email, since)) >= RATE_LIMIT.maxPerEmail) return { ok: false, code: 'rate_limited' };
  }

  const created = await store.createRequest({
    form_id: form.id,
    kind: form.kind,
    student_name: str(values.student_name),
    student_code: str(values.student_id),
    email,
    data: values,
    lang: input.lang,
    idempotency_key: input.idempotencyKey,
  });

  // Human-readable summary for staff emails
  const summary: Record<string, string> = {};
  for (const f of fields) {
    const v = values[f.key];
    if (f.type === 'info' || f.type === 'consent' || v === undefined || v === null || v === '') continue;
    let shown = Array.isArray(v) ? v.join(', ') : String(v);
    if (f.type === 'instructor_select') shown = instructors.find((i) => i.id === v)?.full_name_mn ?? shown;
    if (f.type === 'guideline_select') shown = guidelineByField[f.key]?.find((g) => g.id === v)?.title_mn ?? shown;
    if (f.type === 'select' || f.type === 'radio') shown = f.options.find((o) => o.value === v)?.label_mn ?? shown;
    summary[f.label_mn] = shown;
  }

  // Guideline delivery: only approved documents (approvedGuidelines already filters)
  let guideline: GuidelineLink | null = null;
  const gField = fields.find((f) => f.type === 'guideline_select');
  if (gField) {
    const g = guidelineByField[gField.key]?.find((x) => x.id === values[gField.key]);
    if (g?.link) guideline = { title: input.lang === 'en' && g.title_en ? g.title_en : g.title_mn, url: g.link };
  }

  let studentEmail: DeliveryStatus | 'not_requested' = 'not_requested';
  if (email && (form.send_confirmation || guideline)) {
    studentEmail = await store.sendEmail(
      email,
      confirmationEmail({ publicId: created.public_id, formTitleMn: form.title_mn, formTitleEn: form.title_en, name: str(values.student_name), guideline }),
      created.id,
      guideline ? 'guideline_delivery' : 'confirmation',
    );
  }

  const staff = new Set<string>(form.notify_emails.filter(Boolean));
  if (store.adminNotifyEmail) staff.add(store.adminNotifyEmail);
  for (const to of staff) {
    await store.sendEmail(
      to,
      adminNotificationEmail({ publicId: created.public_id, formTitleMn: form.title_mn, summary, adminUrl: store.adminUrl }),
      created.id,
      'admin_notification',
    );
  }

  if (form.kind === 'meeting') {
    const insField = fields.find((f) => f.type === 'instructor_select');
    const ins = insField ? instructors.find((i) => i.id === values[insField.key]) : null;
    if (ins?.email) {
      await store.sendEmail(ins.email, meetingRequestEmail({ publicId: created.public_id, instructorName: ins.full_name_mn, summary }), created.id, 'meeting_request');
    }
  }

  return { ok: true, publicId: created.public_id, email: studentEmail, duplicate: false, successMessage };
}
