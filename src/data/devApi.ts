/**
 * DEV MODE backend — used only when VITE_SUPABASE_URL is not configured.
 * Keeps a demo database in this browser (localStorage) so the full flow can be demonstrated
 * without credentials. Emails are NEVER sent in dev mode; they are logged as "not_sent_dev_mode".
 * Production uses Supabase (see supabaseApi.ts) where data lives in PostgreSQL with RLS.
 */
import { processSubmission, type SubmissionStore } from '@shared/submit';
import { formatRequestId } from '@shared/forms';
import { statusUpdateEmail, type EmailContent } from '@shared/email';
import { requestLookupCode, verifyLookupCode, type LookupStore } from '@shared/lookup';
import type { AdminUser, EmailLog, Row, StudentRequest, TableName, Tables } from '@/lib/types';
import { localParts } from '@/lib/time';
import { buildSeed } from './seed';
import { SubmitError, type DataApi, type PublicRow, type PublicTable, type SubmitInput, type SubmitResult } from './api';

const KEY = 'ismd-dev-db-v1';
const SESSION_KEY = 'ismd-dev-admin';
type DB = { [K in TableName]: Row<K>[] } & { counters: Record<string, number> };

const DEMO_ACCOUNTS: (AdminUser & { password: string })[] = [
  { id: 'dev-super', email: 'superadmin@demo.local', password: 'demo1234', full_name: 'Super Admin (Demo)', role: 'super_admin', active: true, created_at: '', updated_at: '' },
  { id: 'dev-admin', email: 'admin@demo.local', password: 'demo1234', full_name: 'Department Admin (Demo)', role: 'admin', active: true, created_at: '', updated_at: '' },
];

const nowIso = () => new Date().toISOString();
const uuid = () => crypto.randomUUID();

function freshDb(): DB {
  const seed = buildSeed();
  const ts = nowIso();
  const stamp = <T extends object>(rows: T[] | undefined) => (rows ?? []).map((r) => ({ ...r, created_at: ts, updated_at: ts }));
  return {
    admin_users: DEMO_ACCOUNTS.map(({ password: _p, ...a }) => ({ ...a, created_at: ts, updated_at: ts })),
    department_content: stamp(seed.department_content),
    instructors: stamp(seed.instructors),
    courses: stamp(seed.courses),
    classrooms: stamp(seed.classrooms),
    class_schedules: stamp(seed.class_schedules),
    schedule_exceptions: stamp(seed.schedule_exceptions),
    announcements: stamp(seed.announcements),
    opportunities: stamp(seed.opportunities),
    media_files: stamp(seed.media_files),
    forms: stamp(seed.forms),
    form_fields: stamp(seed.form_fields),
    student_requests: [],
    request_status_history: [],
    request_notes: [],
    email_logs: [],
    audit_logs: [],
    system_settings: [{
      id: 'settings', idle_warning_seconds: 60, idle_reset_seconds: 90, starting_soon_minutes: 15,
      schedule_updated_at: ts, kiosk_notice_mn: null, kiosk_notice_en: null, created_at: ts, updated_at: ts,
    }],
    counters: {},
  } as DB;
}

function load(): DB {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) return JSON.parse(raw) as DB;
  } catch { /* fall through */ }
  const db = freshDb();
  save(db);
  return db;
}
function save(db: DB) {
  localStorage.setItem(KEY, JSON.stringify(db));
}

export function resetDevDb() {
  localStorage.removeItem(KEY);
}

const delay = <T,>(v: T) => new Promise<T>((r) => setTimeout(() => r(v), 120));

function currentAdminSync(): AdminUser | null {
  const id = sessionStorage.getItem(SESSION_KEY);
  return load().admin_users.find((a) => a.id === id && a.active) ?? null;
}

function audit(db: DB, action: string, table: string, recordId: string | null, details: Record<string, unknown> | null = null) {
  const actor = currentAdminSync();
  db.audit_logs.unshift({
    id: uuid(), actor_id: actor?.id ?? null, actor_email: actor?.email ?? null, action, table_name: table, record_id: recordId,
    details, created_at: nowIso(), updated_at: nowIso(),
  });
  db.audit_logs = db.audit_logs.slice(0, 500);
}

function requireAdmin(superOnly = false) {
  const a = currentAdminSync();
  if (!a || (superOnly && a.role !== 'super_admin')) throw new Error('forbidden');
  return a;
}

const isPublic: { [K in PublicTable]?: (r: any, now: Date) => boolean } = {
  department_content: (r) => r.published,
  announcements: (r, now) => r.status === 'published' && new Date(r.publish_at) <= now && (!r.expires_at || new Date(r.expires_at) > now),
  opportunities: (r) => r.status === 'published',
  media_files: (r) => r.public_approved && r.status === 'active',
  forms: (r, now) => r.status === 'active' && (!r.opens_at || new Date(r.opens_at) <= now) && (!r.closes_at || new Date(r.closes_at) > now),
};

function devSendEmail(db: DB, to: string, content: EmailContent, requestId: string | null, template: string): EmailLog {
  const log: EmailLog = {
    id: uuid(), request_id: requestId, to_email: to, template, subject: content.subject, html: content.html,
    status: 'not_sent_dev_mode', provider_id: null, error: 'Dev mode: email provider not configured', attempts: 1,
    created_at: nowIso(), updated_at: nowIso(),
  };
  db.email_logs.unshift(log);
  return log;
}

// One-time lookup codes live only in memory in dev mode (never in localStorage).
const devLookupCodes: { id: string; student_code: string; email: string; code_hash: string; expires_at: string; attempts: number; used_at: string | null; created_at: string }[] = [];

function devLookupStore(): LookupStore {
  const db = load();
  const mine = (code: string) => db.student_requests.filter((r) => (r.student_code ?? '').toUpperCase() === code);
  return {
    contactFor: async (code) => {
      const r = mine(code).find((x) => x.email);
      return r ? { email: r.email!, name: r.student_name } : null;
    },
    countCodesSince: async (code, since) => devLookupCodes.filter((c) => c.student_code === code && c.created_at >= since).length,
    saveCode: async (row) => { devLookupCodes.unshift({ ...row, id: uuid(), attempts: 0, used_at: null, created_at: nowIso() }); },
    latestCode: async (code) => devLookupCodes.find((c) => c.student_code === code) ?? null,
    updateCode: async (id, patch) => { Object.assign(devLookupCodes.find((c) => c.id === id) ?? {}, patch); },
    overview: async (code) => {
      const reqs = mine(code);
      return {
        student_code: code,
        student_name: reqs[0]?.student_name ?? null,
        requests: reqs.map((r) => {
          const f = db.forms.find((x) => x.id === r.form_id);
          return {
            public_id: r.public_id, kind: r.kind, status: r.status, created_at: r.created_at, updated_at: r.updated_at,
            form_title_mn: f?.title_mn ?? '', form_title_en: f?.title_en ?? null,
            history: db.request_status_history.filter((h) => h.request_id === r.id).sort((a, b) => a.created_at.localeCompare(b.created_at)).map((h) => ({ to_status: h.to_status, created_at: h.created_at })),
          };
        }),
      };
    },
    sendEmail: async (to, content) => {
      // the code itself is not kept in the log
      devSendEmail(db, to, { subject: content.subject.replace(/\d{6}/, '••••••'), html: '<p>One-time code email (code not stored)</p>' }, null, 'student_lookup_code');
      save(db);
      return 'not_sent_dev_mode';
    },
  };
}

export function createDevApi(): DataApi {
  return {
    mode: 'dev',

    async requestStudentCode(studentCode) {
      // Dev mode cannot send email, so the code is shown on screen (clearly labelled as dev mode)
      return delay(await requestLookupCode(devLookupStore(), studentCode, new Date(), { revealCode: true }));
    },
    async verifyStudentCode(studentCode, code) {
      return delay(await verifyLookupCode(devLookupStore(), studentCode, code));
    },

    async listPublic<T extends PublicTable>(table: T): Promise<PublicRow<T>[]> {
      const db = load();
      const now = new Date();
      if (table === 'instructors_public') {
        return delay(db.instructors.filter((i) => i.active).map((i) => ({ ...i, email: i.email_public ? i.email : null })) as PublicRow<T>[]);
      }
      if (table === 'form_fields') {
        const visible = new Set(db.forms.filter((f) => isPublic.forms!(f, now)).map((f) => f.id));
        return delay(db.form_fields.filter((f) => visible.has(f.form_id)) as PublicRow<T>[]);
      }
      const rows = db[table as TableName] as unknown[];
      const pred = isPublic[table];
      return delay((pred ? rows.filter((r) => pred(r, now)) : rows) as PublicRow<T>[]);
    },

    async submit(input: SubmitInput): Promise<SubmitResult> {
      const db = load();
      const store: SubmissionStore = {
        adminNotifyEmail: 'ismd-admin@demo.local',
        adminUrl: null,
        getForm: async (id) => db.forms.find((f) => f.id === id) ?? null,
        getFields: async (formId) => db.form_fields.filter((f) => f.form_id === formId).sort((a, b) => a.sort_order - b.sort_order),
        countSubmissions: async (formId) => db.student_requests.filter((r) => r.form_id === formId).length,
        findByIdempotencyKey: async (key) => db.student_requests.find((r) => r.idempotency_key === key) ?? null,
        countRecentByEmail: async (email, since) => db.student_requests.filter((r) => r.email === email && r.created_at >= since).length,
        approvedGuidelines: async (category) =>
          db.media_files
            .filter((f) => f.category === category && f.public_approved && f.status === 'active')
            .map((f) => ({ id: f.id, title_mn: f.title_mn, title_en: f.title_en, category: f.category, link: f.url ? new URL(f.url, location.origin).href : null })),
        activeInstructors: async () => db.instructors.filter((i) => i.active),
        createRequest: async (row) => {
          const year = localParts(new Date()).year;
          db.counters[year] = (db.counters[year] ?? 0) + 1;
          const r: StudentRequest = {
            ...row, id: uuid(), public_id: formatRequestId(year, db.counters[year]), status: 'new', assigned_to: null,
            created_at: nowIso(), updated_at: nowIso(),
          };
          db.student_requests.unshift(r);
          db.request_status_history.push({ id: uuid(), request_id: r.id, from_status: null, to_status: 'new', changed_by: null, note: null, created_at: nowIso(), updated_at: nowIso() });
          return r;
        },
        sendEmail: async (to, content, requestId, template) => devSendEmail(db, to, content, requestId, template).status as 'not_sent_dev_mode',
      };
      // Dev mode cannot store binary uploads; keep the file name only (clearly a dev limitation).
      const values = { ...input.values };
      for (const [k, f] of Object.entries(input.files)) values[k] = `dev-mode-not-uploaded/${f.name}`;
      const out = await processSubmission(store, { ...input, values });
      if (!out.ok) {
        if (out.code === 'validation') throw new SubmitError('validation', out.fieldErrors);
        throw new SubmitError(out.code === 'not_found' ? 'closed' : out.code);
      }
      save(db);
      return delay({ publicId: out.publicId, email: out.email, successMessage: out.successMessage });
    },

    fileUrl(file) {
      return file.url;
    },

    async signIn(email, password) {
      const acc = DEMO_ACCOUNTS.find((a) => a.email === email.trim().toLowerCase() && a.password === password);
      if (!acc) throw new Error('invalid_credentials');
      sessionStorage.setItem(SESSION_KEY, acc.id);
      const db = load();
      audit(db, 'login', 'admin_users', null);
      save(db);
      return delay(currentAdminSync()!);
    },
    async signOut() {
      sessionStorage.removeItem(SESSION_KEY);
    },
    async currentAdmin() {
      return currentAdminSync();
    },

    async list<T extends TableName>(table: T): Promise<Row<T>[]> {
      requireAdmin();
      return delay([...(load()[table] as Row<T>[])]);
    },

    async upsert<T extends TableName>(table: T, row: Partial<Row<T>>): Promise<Row<T>> {
      requireAdmin(table === 'admin_users' || table === 'system_settings');
      const db = load();
      const rows = db[table] as Row<T>[];
      const idx = row.id ? rows.findIndex((r) => r.id === row.id) : -1;
      const ts = nowIso();
      let saved: Row<T>;
      if (idx >= 0) {
        const prev = rows[idx];
        saved = { ...prev, ...row, updated_at: ts } as Row<T>;
        rows[idx] = saved;
        if (table === 'student_requests') {
          const p = prev as unknown as StudentRequest;
          const n = saved as unknown as StudentRequest;
          if (p.status !== n.status) {
            db.request_status_history.push({ id: uuid(), request_id: n.id, from_status: p.status, to_status: n.status, changed_by: currentAdminSync()?.id ?? null, note: null, created_at: ts, updated_at: ts });
            audit(db, 'update', table, n.id, { from: p.status, to: n.status });
          }
        } else audit(db, 'update', table, saved.id);
      } else {
        saved = { ...row, id: row.id ?? uuid(), created_at: ts, updated_at: ts } as Row<T>;
        rows.push(saved);
        audit(db, 'insert', table, saved.id);
      }
      if (table === 'class_schedules' || table === 'schedule_exceptions') db.system_settings[0].schedule_updated_at = ts;
      save(db);
      return delay(saved);
    },

    async remove(table, id) {
      requireAdmin(table === 'admin_users');
      const db = load();
      (db[table] as { id: string }[]) = (db[table] as { id: string }[]).filter((r) => r.id !== id);
      if (table === 'forms') db.form_fields = db.form_fields.filter((f) => f.form_id !== id);
      if (table === 'class_schedules' || table === 'schedule_exceptions') db.system_settings[0].schedule_updated_at = nowIso();
      audit(db, 'delete', table, id);
      save(db);
    },

    async saveFormFields(formId, fields) {
      requireAdmin();
      const db = load();
      const ts = nowIso();
      db.form_fields = [
        ...db.form_fields.filter((f) => f.form_id !== formId),
        ...fields.map((f, i) => ({ ...f, form_id: formId, sort_order: i, created_at: f.created_at || ts, updated_at: ts })),
      ];
      audit(db, 'update', 'form_fields', formId);
      save(db);
    },

    async uploadPublicFile(file) {
      requireAdmin();
      if (file.size > 1_500_000) throw new Error('Dev mode: files over 1.5 MB need Supabase Storage');
      const url = await new Promise<string>((res, rej) => {
        const r = new FileReader();
        r.onload = () => res(String(r.result));
        r.onerror = rej;
        r.readAsDataURL(file);
      });
      return { storage_path: '', url };
    },

    async requestAttachmentUrl() {
      return null; // dev mode does not store student uploads
    },

    async retryEmail(logId) {
      requireAdmin();
      const db = load();
      const log = db.email_logs.find((l) => l.id === logId);
      if (!log) throw new Error('not_found');
      log.attempts += 1;
      log.updated_at = nowIso();
      log.error = 'Dev mode: email provider not configured';
      save(db);
      return delay({ ...log });
    },

    async sendStatusEmail(request, message) {
      requireAdmin();
      const db = load();
      if (!request.email) throw new Error('no_email');
      const log = devSendEmail(db, request.email, statusUpdateEmail({ publicId: request.public_id, status: request.status, message, name: request.student_name }), request.id, 'status_update');
      save(db);
      return delay(log);
    },
  };
}

export type { Tables };
