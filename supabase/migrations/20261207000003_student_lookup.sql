-- "My information" on the kiosk: one-time codes emailed to students.
-- Only the student-lookup Edge Function (service role) touches this table:
-- RLS is on and there are no policies, so anon/authenticated users can neither read nor write it.
create table public.student_lookup_codes (
  id uuid primary key default gen_random_uuid(),
  student_code text not null,
  email text not null,
  code_hash text not null,          -- sha-256, the code itself is never stored
  expires_at timestamptz not null,
  attempts int not null default 0,
  used_at timestamptz,
  created_at timestamptz not null default now()
);
create index on public.student_lookup_codes (student_code, created_at desc);
create index on public.student_requests (upper(student_code));
alter table public.student_lookup_codes enable row level security;
revoke all on public.student_lookup_codes from anon, authenticated;

-- housekeeping: codes older than a day are useless
create or replace function public.purge_student_lookup_codes() returns void
language sql security definer set search_path = public as $$
  delete from public.student_lookup_codes where created_at < now() - interval '1 day';
$$;
revoke execute on function public.purge_student_lookup_codes() from anon, authenticated;
