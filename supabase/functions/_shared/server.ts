// Deno-only helpers for Edge Functions.
// deno-lint-ignore-file no-explicit-any
import { createClient, type SupabaseClient } from 'npm:@supabase/supabase-js@2';
import type { EmailContent } from './email.ts';
import type { DeliveryStatus } from './submit.ts';

export const cors = {
  'Access-Control-Allow-Origin': Deno.env.get('ALLOWED_ORIGIN') ?? '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

export function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), { status, headers: { ...cors, 'Content-Type': 'application/json' } });
}

/** Service-role client: bypasses RLS. Never expose this key to the browser. */
export function serviceClient(): SupabaseClient {
  return createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, {
    auth: { persistSession: false },
  });
}

/**
 * Sends through Resend and records the result in email_logs.
 * Returns 'sent' only when the provider accepted the message.
 * Without RESEND_API_KEY the email is logged as not_sent_dev_mode (never reported as sent).
 */
export async function sendAndLog(
  db: SupabaseClient,
  to: string,
  content: EmailContent,
  requestId: string | null,
  template: string,
  existingLogId?: string,
  /** What to keep in email_logs instead of the sent HTML (e.g. to avoid storing one-time codes) */
  logged?: { subject: string; html: string },
): Promise<{ status: DeliveryStatus; logId: string }> {
  const key = Deno.env.get('RESEND_API_KEY');
  const from = Deno.env.get('EMAIL_FROM') ?? 'ISMD Connect <onboarding@resend.dev>';
  let status: DeliveryStatus = 'not_sent_dev_mode';
  let providerId: string | null = null;
  let error: string | null = key ? null : 'RESEND_API_KEY is not configured';

  if (key) {
    try {
      const res = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ from, to: [to], subject: content.subject, html: content.html }),
      });
      const body: any = await res.json().catch(() => ({}));
      if (res.ok && body.id) {
        status = 'sent';
        providerId = body.id;
      } else {
        status = 'failed';
        error = `${res.status}: ${body?.message ?? 'unknown error'}`;
      }
    } catch (e) {
      status = 'failed';
      error = String(e);
    }
  }

  if (existingLogId) {
    const { data: prev } = await db.from('email_logs').select('attempts').eq('id', existingLogId).single();
    await db.from('email_logs').update({ status, provider_id: providerId, error, attempts: (prev?.attempts ?? 0) + 1 }).eq('id', existingLogId);
    return { status, logId: existingLogId };
  }
  const { data } = await db
    .from('email_logs')
    .insert({ request_id: requestId, to_email: to, template, subject: (logged ?? content).subject, html: (logged ?? content).html, status, provider_id: providerId, error, attempts: 1 })
    .select('id')
    .single();
  return { status, logId: data?.id };
}

export function publicFileLink(file: { storage_path: string | null; url: string | null }): string | null {
  const site = Deno.env.get('PUBLIC_SITE_URL') ?? '';
  if (file.storage_path) return `${Deno.env.get('SUPABASE_URL')}/storage/v1/object/public/public-docs/${file.storage_path}`;
  if (file.url) return file.url.startsWith('/') ? site.replace(/\/$/, '') + file.url : file.url;
  return null;
}
