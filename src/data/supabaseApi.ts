import { createClient, FunctionsHttpError } from '@supabase/supabase-js';
import type { AdminUser, EmailLog, Row, TableName } from '@/lib/types';
import { SubmitError, type DataApi, type PublicRow, type PublicTable, type SubmitInput, type SubmitResult } from './api';
import type { RequestCodeResult, VerifyResult } from '@shared/lookup';

const ORDER: Partial<Record<string, { col: string; asc: boolean }>> = {
  announcements: { col: 'publish_at', asc: false },
  student_requests: { col: 'created_at', asc: false },
  email_logs: { col: 'created_at', asc: false },
  audit_logs: { col: 'created_at', asc: false },
  form_fields: { col: 'sort_order', asc: true },
  department_content: { col: 'sort_order', asc: true },
};

export function createSupabaseApi(url: string, anonKey: string): DataApi {
  // Only the PUBLIC anon key is used in the browser. RLS enforces what it can do.
  // Admin sessions live in sessionStorage so they end when the browser closes.
  const sb = createClient(url, anonKey, { auth: { storage: sessionStorage, persistSession: true } });

  /** student-lookup answers 4xx with a JSON body ({ ok:false, error }) that the kiosk shows to the student */
  async function lookupCall(body: Record<string, string>): Promise<unknown> {
    const { data, error } = await sb.functions.invoke('student-lookup', { body });
    if (!error) return data;
    if (error instanceof FunctionsHttpError) {
      const b = await error.context.json().catch(() => null);
      if (b && b.ok === false && b.error !== 'server') return b;
    }
    throw new Error('network');
  }

  async function check<T>(p: PromiseLike<{ data: T | null; error: { message: string } | null }>): Promise<T> {
    const { data, error } = await p;
    if (error) throw new Error(error.message);
    return data as T;
  }

  async function query(table: string) {
    let q = sb.from(table).select('*');
    const o = ORDER[table];
    if (o) q = q.order(o.col, { ascending: o.asc });
    if (table === 'audit_logs') q = q.limit(500);
    return check(q);
  }

  return {
    mode: 'supabase',

    async listPublic<T extends PublicTable>(table: T) {
      return (await query(table)) as PublicRow<T>[];
    },

    async submit(input: SubmitInput): Promise<SubmitResult> {
      const values = { ...input.values };
      // Upload attachments to the private bucket (anon can only INSERT under incoming/)
      for (const [key, file] of Object.entries(input.files)) {
        const safe = file.name.replace(/[^\w.-]+/g, '_').slice(-80);
        const path = `incoming/${crypto.randomUUID()}/${safe}`;
        const { error } = await sb.storage.from('request-files').upload(path, file, { upsert: false });
        if (error) throw new SubmitError('network', {}, error.message);
        values[key] = path;
      }
      const { data, error } = await sb.functions.invoke('submit-request', {
        body: { formId: input.formId, values, lang: input.lang, idempotencyKey: input.idempotencyKey },
      });
      if (error) {
        if (error instanceof FunctionsHttpError) {
          const body = await error.context.json().catch(() => ({}));
          const code = body.error as SubmitError['code'];
          if (code === 'validation') throw new SubmitError('validation', body.fieldErrors ?? {});
          throw new SubmitError(['closed', 'limit_reached', 'rate_limited'].includes(code) ? code : 'server');
        }
        throw new SubmitError('network');
      }
      return data as SubmitResult;
    },

    async requestStudentCode(studentCode) {
      return lookupCall({ action: 'request', studentCode }) as Promise<RequestCodeResult>;
    },
    async verifyStudentCode(studentCode, code) {
      return lookupCall({ action: 'verify', studentCode, code }) as Promise<VerifyResult>;
    },

    fileUrl(file) {
      if (file.storage_path) return sb.storage.from('public-docs').getPublicUrl(file.storage_path).data.publicUrl;
      return file.url;
    },

    async signIn(email, password) {
      const { error } = await sb.auth.signInWithPassword({ email, password });
      if (error) throw new Error('invalid_credentials');
      const admin = await this.currentAdmin();
      if (!admin) {
        await sb.auth.signOut();
        throw new Error('not_admin');
      }
      return admin;
    },
    async signOut() {
      await sb.auth.signOut();
    },
    async currentAdmin() {
      const { data } = await sb.auth.getUser();
      if (!data.user) return null;
      const { data: admin } = await sb.from('admin_users').select('*').eq('id', data.user.id).eq('active', true).maybeSingle();
      return (admin as AdminUser) ?? null;
    },

    async list<T extends TableName>(table: T) {
      return (await query(table)) as Row<T>[];
    },
    async upsert<T extends TableName>(table: T, row: Partial<Row<T>>) {
      const { created_at: _c, updated_at: _u, ...rest } = row as Record<string, unknown>;
      return (await check(sb.from(table).upsert(rest).select('*').single())) as Row<T>;
    },
    async remove(table, id) {
      await check(sb.from(table).delete().eq('id', id));
    },
    async saveFormFields(formId, fields) {
      const keep = fields.map((f) => f.id);
      const existing = (await check(sb.from('form_fields').select('id').eq('form_id', formId))) as { id: string }[];
      const toDelete = existing.map((e) => e.id).filter((id) => !keep.includes(id));
      if (toDelete.length) await check(sb.from('form_fields').delete().in('id', toDelete));
      if (fields.length) {
        await check(
          sb.from('form_fields').upsert(
            fields.map(({ created_at: _c, updated_at: _u, ...f }, i) => ({ ...f, form_id: formId, sort_order: i })),
          ),
        );
      }
    },
    async uploadPublicFile(file) {
      const safe = file.name.replace(/[^\w.-]+/g, '_').slice(-80);
      const path = `${new Date().getFullYear()}/${crypto.randomUUID()}-${safe}`;
      const { error } = await sb.storage.from('public-docs').upload(path, file);
      if (error) throw new Error(error.message);
      return { storage_path: path, url: null };
    },
    async requestAttachmentUrl(path) {
      const { data } = await sb.storage.from('request-files').createSignedUrl(path, 300);
      return data?.signedUrl ?? null;
    },
    async retryEmail(logId) {
      const { data, error } = await sb.functions.invoke('admin-email', { body: { action: 'retry', logId } });
      if (error) throw new Error(error.message);
      return data as EmailLog;
    },
    async sendStatusEmail(request, message) {
      const { data, error } = await sb.functions.invoke('admin-email', { body: { action: 'status_update', requestId: request.id, message } });
      if (error) throw new Error(error.message);
      return data as EmailLog;
    },
  };
}
