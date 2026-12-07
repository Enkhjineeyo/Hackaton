// POST /functions/v1/submit-request
// Public endpoint used by the kiosk. Validates server-side, saves with the service role,
// generates the request ID and sends emails. Students never get direct table access.
// deno-lint-ignore-file no-explicit-any
import { processSubmission, type SubmissionStore } from '../_shared/submit.ts';
import { cors, json, publicFileLink, sendAndLog, serviceClient } from '../_shared/server.ts';

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });
  if (req.method !== 'POST') return json({ error: 'method_not_allowed' }, 405);

  let body: any;
  try {
    body = await req.json();
  } catch {
    return json({ error: 'bad_request' }, 400);
  }
  const { formId, values, lang, idempotencyKey } = body ?? {};
  if (typeof formId !== 'string' || typeof idempotencyKey !== 'string' || idempotencyKey.length < 8 || typeof values !== 'object' || values === null) {
    return json({ error: 'bad_request' }, 400);
  }

  const db = serviceClient();
  const store: SubmissionStore = {
    adminNotifyEmail: Deno.env.get('ADMIN_NOTIFY_EMAIL') ?? null,
    adminUrl: Deno.env.get('PUBLIC_SITE_URL') ? `${Deno.env.get('PUBLIC_SITE_URL')}/admin/requests` : null,
    async getForm(id) {
      const { data } = await db.from('forms').select('*').eq('id', id).maybeSingle();
      return data;
    },
    async getFields(formId) {
      const { data } = await db.from('form_fields').select('*').eq('form_id', formId).order('sort_order');
      return data ?? [];
    },
    async countSubmissions(formId) {
      const { count } = await db.from('student_requests').select('id', { count: 'exact', head: true }).eq('form_id', formId);
      return count ?? 0;
    },
    async findByIdempotencyKey(key) {
      const { data } = await db.from('student_requests').select('public_id').eq('idempotency_key', key).maybeSingle();
      return data;
    },
    async countRecentByEmail(email, since) {
      const { count } = await db.from('student_requests').select('id', { count: 'exact', head: true }).eq('email', email).gte('created_at', since);
      return count ?? 0;
    },
    async approvedGuidelines(category) {
      const { data } = await db.from('media_files').select('*').eq('category', category).eq('public_approved', true).eq('status', 'active');
      return (data ?? []).map((f: any) => ({ id: f.id, title_mn: f.title_mn, title_en: f.title_en, category: f.category, link: publicFileLink(f) }));
    },
    async activeInstructors() {
      const { data } = await db.from('instructors').select('id, full_name_mn, email').eq('active', true);
      return data ?? [];
    },
    async createRequest(row) {
      const { data: pid, error: e1 } = await db.rpc('next_request_public_id');
      if (e1) throw e1;
      const { data, error } = await db.from('student_requests').insert({ ...row, public_id: pid }).select('id, public_id').single();
      if (error) throw error;
      // Register uploaded files (uploaded by the kiosk to request-files/incoming/...)
      const attachments = Object.entries(row.data)
        .filter(([, v]) => typeof v === 'string' && /^incoming\/[0-9a-f-]{36}\/[^/]+$/.test(v))
        .map(([k, v]) => ({ request_id: data.id, field_key: k, storage_path: v as string, file_name: (v as string).split('/').pop() }));
      if (attachments.length) await db.from('request_attachments').insert(attachments);
      return data;
    },
    async sendEmail(to, content, requestId, template) {
      return (await sendAndLog(db, to, content, requestId, template)).status;
    },
  };

  try {
    const out = await processSubmission(store, { formId, values, lang: lang === 'en' ? 'en' : 'mn', idempotencyKey });
    if (!out.ok) {
      const status = { not_found: 404, closed: 409, limit_reached: 409, rate_limited: 429, validation: 422 }[out.code];
      return json({ error: out.code, fieldErrors: out.fieldErrors ?? {} }, status);
    }
    return json({ publicId: out.publicId, email: out.email, successMessage: out.successMessage });
  } catch (e) {
    console.error('submit-request failed', e);
    return json({ error: 'server' }, 500);
  }
});
