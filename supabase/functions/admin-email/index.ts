// POST /functions/v1/admin-email   (requires an admin's JWT)
// { action: 'retry', logId } — resend a failed email
// { action: 'status_update', requestId, message } — email the student about the current status
// deno-lint-ignore-file no-explicit-any
import { createClient } from 'npm:@supabase/supabase-js@2';
import { statusUpdateEmail } from '../_shared/email.ts';
import { cors, json, sendAndLog, serviceClient } from '../_shared/server.ts';

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });
  const auth = req.headers.get('Authorization') ?? '';
  // Verify the caller is an active admin using their own JWT (RLS-aware client)
  const userClient = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_ANON_KEY')!, {
    global: { headers: { Authorization: auth } },
    auth: { persistSession: false },
  });
  const { data: isAdmin } = await userClient.rpc('is_admin');
  if (!isAdmin) return json({ error: 'forbidden' }, 403);

  const db = serviceClient();
  const body: any = await req.json().catch(() => ({}));

  if (body.action === 'retry' && typeof body.logId === 'string') {
    const { data: log } = await db.from('email_logs').select('*').eq('id', body.logId).single();
    if (!log) return json({ error: 'not_found' }, 404);
    if (log.status === 'sent') return json({ error: 'already_sent' }, 409);
    // one-time codes are not stored, so they cannot be re-sent; the student simply asks for a new code
    if (log.template === 'student_lookup_code') return json({ error: 'not_retryable' }, 409);
    await sendAndLog(db, log.to_email, { subject: log.subject, html: log.html }, log.request_id, log.template, log.id);
    const { data } = await db.from('email_logs').select('*').eq('id', log.id).single();
    return json(data);
  }

  if (body.action === 'status_update' && typeof body.requestId === 'string') {
    const { data: r } = await db.from('student_requests').select('*').eq('id', body.requestId).single();
    if (!r?.email) return json({ error: 'no_email' }, 400);
    const content = statusUpdateEmail({ publicId: r.public_id, status: r.status, message: String(body.message ?? '').slice(0, 2000), name: r.student_name });
    const { logId } = await sendAndLog(db, r.email, content, r.id, 'status_update');
    const { data } = await db.from('email_logs').select('*').eq('id', logId).single();
    return json(data);
  }
  return json({ error: 'bad_request' }, 400);
});
