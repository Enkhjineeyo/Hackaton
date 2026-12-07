// Applies all migrations + seed to an in-memory Postgres (PGlite) with minimal Supabase stubs,
// then checks the main RLS rules. Usage: npx tsx scripts/check-migrations.ts
import { PGlite } from '@electric-sql/pglite';
import { readdirSync, readFileSync } from 'node:fs';

const db = new PGlite();
const stub = `
create role anon; create role authenticated; create role service_role bypassrls;
create schema auth; create schema storage;
create table auth.users (id uuid primary key, email text);
create or replace function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
create table storage.buckets (id text primary key, name text, public boolean, file_size_limit bigint);
create table storage.objects (id uuid primary key default gen_random_uuid(), bucket_id text, name text);
create or replace function storage.foldername(name text) returns text[] language sql as $$ select string_to_array(name, '/') $$;
grant usage on schema public to anon, authenticated, service_role;
alter default privileges in schema public grant all on tables to anon, authenticated, service_role;
alter default privileges in schema public grant all on functions to anon, authenticated, service_role;
`;
await db.exec(stub);
const dir = new URL('../supabase/migrations/', import.meta.url);
for (const f of readdirSync(dir).sort()) {
  try { await db.exec(readFileSync(new URL(f, dir), "utf8")); } catch (e: any) { console.error(f, e.message, e.position); process.exit(1); }
  console.log('applied', f);
}
await db.exec(readFileSync(new URL('../supabase/seed.sql', import.meta.url), 'utf8'));
console.log('seeded');

// supabase/setup.sql (the one-paste file for the SQL Editor) must also apply cleanly on an empty database
{
  const fresh = new PGlite();
  await fresh.exec(stub);
  try { await fresh.exec(readFileSync(new URL('../supabase/setup.sql', import.meta.url), 'utf8')); } catch (e: any) { console.error('setup.sql', e.message); process.exit(1); }
  const n = await fresh.query<{ n: number }>('select count(*)::int as n from public.instructors');
  console.log('setup.sql applied on an empty database,', n.rows[0].n, 'instructors');
  await fresh.close();
}

const as = async (role: string, sub: string | null, sql: string) => {
  await db.exec(`reset role; select set_config('request.jwt.claim.sub', '${sub ?? ''}', false); set role ${role};`);
  try {
    return (await db.query(sql)).rows;
  } finally {
    await db.exec('reset role');
  }
};
const assert = (cond: unknown, msg: string) => {
  if (!cond) { console.error('FAIL', msg); process.exitCode = 1; } else console.log('ok  ', msg);
};

// service role creates a request like the edge function would
const pid = (await db.query<{ id: string }>('select public.next_request_public_id() as id')).rows[0].id;
assert(/^ISMD-\d{4}-0001$/.test(pid), `request id format ${pid}`);
await db.exec(`insert into public.student_requests (public_id, form_id, kind, student_name, email, idempotency_key)
  values ('${pid}', '80000000-0000-4000-8000-000000000001', 'leave', 'Test', 't@example.com', 'k1')`);

assert((await as('anon', null, 'select * from public.student_requests')).length === 0, 'anon cannot read requests');
let blocked = false;
try { await as('anon', null, `insert into public.student_requests (public_id, form_id, kind, idempotency_key) values ('x', '80000000-0000-4000-8000-000000000001', 'leave', 'k2')`); } catch { blocked = true; }
assert(blocked, 'anon cannot insert requests directly');
assert((await as('anon', null, `select * from public.announcements where status <> 'published'`)).length === 0 && (await as('anon', null, `select * from public.announcements`)).length === 6, 'anon sees only published announcements');
assert((await as('anon', null, `select * from public.instructors`)).length === 0, 'anon cannot read raw instructors table');
await db.exec(`reset role; insert into public.student_lookup_codes (student_code, email, code_hash, expires_at) values ('B231940001', 's@example.com', 'h', now() + interval '10 minutes')`);
for (const role of ['anon', 'authenticated']) {
  let hidden = false;
  try { hidden = (await as(role, null, 'select * from public.student_lookup_codes')).length === 0; } catch { hidden = true; }
  assert(hidden, `${role} cannot read one-time lookup codes`);
}
await db.exec(`update public.instructors set email = 'private@example.com', email_public = false where full_name_mn = 'Ш.Ганболд'`);
const pub = await as('anon', null, `select email, email_public from public.instructors_public`);
assert(pub.length === 10 && pub.every((r: any) => r.email_public || r.email === null), 'public view hides non-approved emails');
assert((await as('anon', null, `select * from public.media_files`)).length === 14, 'anon sees only approved files');
assert((await as('anon', null, `select * from public.form_fields`)).length > 10, 'anon sees fields of active forms');

const adminId = '00000000-0000-4000-8000-0000000000aa';
await db.exec(`insert into auth.users values ('${adminId}', 'admin@example.com');
  insert into public.admin_users (id, email, full_name, role) values ('${adminId}', 'admin@example.com', 'Admin', 'admin');`);
assert((await as('authenticated', adminId, 'select * from public.student_requests')).length === 1, 'admin reads requests');
await as('authenticated', adminId, `update public.student_requests set status = 'under_review'`);
const hist = await db.query('select from_status, to_status, changed_by from public.request_status_history order by created_at');
assert(hist.rows.length === 2 && (hist.rows[1] as any).changed_by === adminId, 'status history recorded with actor');
const audit = await db.query(`select * from public.audit_logs where table_name = 'student_requests' and action = 'update'`);
assert(audit.rows.length === 1, 'audit log written');
let denied = false;
try { await as('authenticated', adminId, `update public.system_settings set idle_reset_seconds = 120`); } catch { denied = true; }
const s = await db.query<{ idle_reset_seconds: number }>('select idle_reset_seconds from public.system_settings');
assert(denied || s.rows[0].idle_reset_seconds === 90, 'plain admin cannot change system settings');
await as('authenticated', adminId, `insert into public.class_schedules (course_id, classroom_id, day_of_week, start_time, end_time, valid_from, valid_to)
  values ('20000000-0000-4000-8000-000000000001', '30000000-0000-4000-8000-000000000001', 7, '10:00', '11:00', '2026-09-01', '2027-01-31')`);
const su = await db.query<{ schedule_updated_at: string | null }>('select schedule_updated_at from public.system_settings');
assert(su.rows[0].schedule_updated_at !== null, 'schedule freshness timestamp updated');
const randomUser = '00000000-0000-4000-8000-0000000000bb';
assert((await as('authenticated', randomUser, 'select * from public.student_requests')).length === 0, 'non-admin authenticated user cannot read requests');
