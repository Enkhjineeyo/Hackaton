// "My information" lookup for students on the kiosk. Dependency-free: used by the
// student-lookup Edge Function and by dev mode.
//
// A student code is not a secret (it is printed on ID cards), so it never unlocks data on its own:
// a 6-digit one-time code is emailed to the address the student used in their own requests.
// Only a hash of the code is stored; codes expire, allow few attempts and are rate limited.
import { lookupCodeEmail, type EmailContent } from './email.ts';
import type { DeliveryStatus } from './submit.ts';

export const LOOKUP = { codeMinutes: 10, maxAttempts: 5, windowMinutes: 15, maxCodesPerWindow: 3 } as const;
const STUDENT_CODE_RE = /^[A-Za-z0-9]{6,12}$/;

export function normalizeStudentCode(s: unknown): string | null {
  const v = typeof s === 'string' ? s.trim().toUpperCase() : '';
  return STUDENT_CODE_RE.test(v) ? v : null;
}

export async function hashLookupCode(studentCode: string, code: string): Promise<string> {
  const bytes = new TextEncoder().encode(`ismd-lookup:${studentCode}:${code}`);
  const digest = await crypto.subtle.digest('SHA-256', bytes);
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

export function generateLookupCode(): string {
  const n = crypto.getRandomValues(new Uint32Array(1))[0] % 1_000_000;
  return String(n).padStart(6, '0');
}

export function maskEmail(email: string): string {
  const [user, domain = ''] = email.split('@');
  return `${user.slice(0, 1)}${'•'.repeat(Math.max(2, Math.min(6, user.length - 1)))}@${domain}`;
}

/** What the student may see about one of their own requests. No form answers, notes or emails. */
export interface MyRequest {
  public_id: string;
  kind: string;
  form_title_mn: string;
  form_title_en: string | null;
  status: string;
  created_at: string;
  updated_at: string;
  history: { to_status: string; created_at: string }[];
}
export interface MyOverview {
  student_code: string;
  student_name: string | null;
  requests: MyRequest[];
}

export interface LookupStore {
  /** Most recent email + name the student entered in their own requests */
  contactFor(studentCode: string): Promise<{ email: string; name: string | null } | null>;
  countCodesSince(studentCode: string, sinceIso: string): Promise<number>;
  saveCode(row: { student_code: string; email: string; code_hash: string; expires_at: string }): Promise<void>;
  latestCode(studentCode: string): Promise<{ id: string; code_hash: string; expires_at: string; attempts: number; used_at: string | null } | null>;
  updateCode(id: string, patch: { attempts?: number; used_at?: string }): Promise<void>;
  overview(studentCode: string): Promise<MyOverview>;
  sendEmail(to: string, content: EmailContent): Promise<DeliveryStatus>;
}

export type RequestCodeResult =
  | { ok: true; masked_email: string | null; delivery: DeliveryStatus | null; dev_code?: string }
  | { ok: false; error: 'invalid_code_format' | 'rate_limited' };

/**
 * Sends a one-time code. The answer looks the same whether or not the student code is known
 * (masked_email/delivery are null when it is not), so the kiosk cannot be used to probe who submitted requests.
 */
export async function requestLookupCode(store: LookupStore, rawCode: unknown, now = new Date(), opts: { revealCode?: boolean } = {}): Promise<RequestCodeResult> {
  const studentCode = normalizeStudentCode(rawCode);
  if (!studentCode) return { ok: false, error: 'invalid_code_format' };
  const since = new Date(now.getTime() - LOOKUP.windowMinutes * 60_000).toISOString();
  if ((await store.countCodesSince(studentCode, since)) >= LOOKUP.maxCodesPerWindow) return { ok: false, error: 'rate_limited' };

  const contact = await store.contactFor(studentCode);
  if (!contact) return { ok: true, masked_email: null, delivery: null };

  const code = generateLookupCode();
  await store.saveCode({
    student_code: studentCode,
    email: contact.email,
    code_hash: await hashLookupCode(studentCode, code),
    expires_at: new Date(now.getTime() + LOOKUP.codeMinutes * 60_000).toISOString(),
  });
  const delivery = await store.sendEmail(contact.email, lookupCodeEmail({ code, name: contact.name, minutes: LOOKUP.codeMinutes }));
  return { ok: true, masked_email: maskEmail(contact.email), delivery, ...(opts.revealCode ? { dev_code: code } : {}) };
}

export type VerifyResult = { ok: true; overview: MyOverview } | { ok: false; error: 'invalid_code_format' | 'wrong_code' | 'expired' | 'too_many_attempts' };

export async function verifyLookupCode(store: LookupStore, rawStudentCode: unknown, rawCode: unknown, now = new Date()): Promise<VerifyResult> {
  const studentCode = normalizeStudentCode(rawStudentCode);
  const code = typeof rawCode === 'string' ? rawCode.trim() : '';
  if (!studentCode || !/^\d{6}$/.test(code)) return { ok: false, error: 'invalid_code_format' };
  const row = await store.latestCode(studentCode);
  if (!row || row.used_at) return { ok: false, error: 'wrong_code' };
  if (new Date(row.expires_at) <= now) return { ok: false, error: 'expired' };
  if (row.attempts >= LOOKUP.maxAttempts) return { ok: false, error: 'too_many_attempts' };
  if ((await hashLookupCode(studentCode, code)) !== row.code_hash) {
    await store.updateCode(row.id, { attempts: row.attempts + 1 });
    return { ok: false, error: row.attempts + 1 >= LOOKUP.maxAttempts ? 'too_many_attempts' : 'wrong_code' };
  }
  await store.updateCode(row.id, { used_at: now.toISOString() });
  return { ok: true, overview: await store.overview(studentCode) };
}
