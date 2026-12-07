// POST /functions/v1/student-lookup
// { action: 'request', studentCode }        → emails a one-time code to the address used in the student's requests
// { action: 'verify', studentCode, code }   → returns the student's own requests and their status history
// Public (kiosk) endpoint; all table access is with the service role, never from the browser.
// deno-lint-ignore-file no-explicit-any
import { requestLookupCode, verifyLookupCode, type LookupStore } from '../_shared/lookup.ts';
import { cors, json, sendAndLog, serviceClient } from '../_shared/server.ts';

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });
  if (req.method !== 'POST') return json({ error: 'method_not_allowed' }, 405);
  let body: any;
  try {
    body = await req.json();
  } catch {
    return json({ error: 'bad_request' }, 400);
  }

  const db = serviceClient();
  const store: LookupStore = {
    async contactFor(code) {
      const { data } = await db.from('student_requests').select('email, student_name').ilike('student_code', code).not('email', 'is', null)
        .order('created_at', { ascending: false }).limit(1).maybeSingle();
      return data ? { email: data.email, name: data.student_name } : null;
    },
    async countCodesSince(code, since) {
      const { count } = await db.from('student_lookup_codes').select('id', { count: 'exact', head: true }).eq('student_code', code).gte('created_at', since);
      return count ?? 0;
    },
    async saveCode(row) {
      const { error } = await db.from('student_lookup_codes').insert(row);
      if (error) throw error;
    },
    async latestCode(code) {
      const { data } = await db.from('student_lookup_codes').select('id, code_hash, expires_at, attempts, used_at').eq('student_code', code)
        .order('created_at', { ascending: false }).limit(1).maybeSingle();
      return data;
    },
    async updateCode(id, patch) {
      await db.from('student_lookup_codes').update(patch).eq('id', id);
    },
    async overview(code) {
      const { data: reqs } = await db.from('student_requests')
        .select('id, public_id, kind, status, student_name, created_at, updated_at, forms(title_mn, title_en)')
        .ilike('student_code', code).order('created_at', { ascending: false }).limit(50);
      const ids = (reqs ?? []).map((r: any) => r.id);
      const { data: hist } = ids.length
        ? await db.from('request_status_history').select('request_id, to_status, created_at').in('request_id', ids).order('created_at')
        : { data: [] as any[] };
      return {
        student_code: code,
        student_name: reqs?.[0]?.student_name ?? null,
        requests: (reqs ?? []).map((r: any) => ({
          public_id: r.public_id, kind: r.kind, status: r.status, created_at: r.created_at, updated_at: r.updated_at,
          form_title_mn: r.forms?.title_mn ?? '', form_title_en: r.forms?.title_en ?? null,
          history: (hist ?? []).filter((h: any) => h.request_id === r.id).map((h: any) => ({ to_status: h.to_status, created_at: h.created_at })),
        })),
      };
    },
    async sendEmail(to, content) {
      // the one-time code is not kept in email_logs
      const logged = { subject: '[ISMD] Баталгаажуулах код / Verification code', html: '<p>One-time code email (code not stored)</p>' };
      return (await sendAndLog(db, to, content, null, 'student_lookup_code', undefined, logged)).status;
    },
  };

  try {
    if (body?.action === 'request') {
      const r = await requestLookupCode(store, body.studentCode);
      return json(r, r.ok ? 200 : r.error === 'rate_limited' ? 429 : 400);
    }
    if (body?.action === 'verify') {
      const r = await verifyLookupCode(store, body.studentCode, body.code);
      return json(r, r.ok ? 200 : 400);
    }
    return json({ error: 'bad_request' }, 400);
  } catch (e) {
    console.error(e);
    return json({ ok: false, error: 'server' }, 500);
  }
});
