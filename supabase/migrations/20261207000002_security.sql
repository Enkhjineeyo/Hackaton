-- ISMD CONNECT — roles, Row Level Security, audit, request IDs, storage
-- Model:
--   anon (kiosk)      : read published/public data only. Cannot read or write student requests directly;
--                       submissions go through the `submit-request` Edge Function (service role).
--   admin             : manage content, schedules, forms, requests.
--   super_admin       : everything admin can + manage admin accounts and system settings.

create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.admin_users where id = auth.uid() and active);
$$;

create or replace function public.is_super_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.admin_users where id = auth.uid() and active and role = 'super_admin');
$$;

-- ---------- request id generator: ISMD-2026-0001 ----------
create or replace function public.next_request_public_id() returns text
language plpgsql security definer set search_path = public as $$
declare y int := extract(year from (now() at time zone 'Asia/Ulaanbaatar'))::int; n int;
begin
  insert into public.request_counters (year, last) values (y, 1)
  on conflict (year) do update set last = request_counters.last + 1
  returning last into n;
  return 'ISMD-' || y || '-' || lpad(n::text, 4, '0');
end $$;
revoke all on function public.next_request_public_id() from public, anon, authenticated;

-- ---------- status history (automatic, cannot be skipped by the client) ----------
create or replace function public.log_request_status() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if tg_op = 'INSERT' then
    insert into public.request_status_history (request_id, from_status, to_status, changed_by)
    values (new.id, null, new.status, auth.uid());
  elsif new.status is distinct from old.status then
    insert into public.request_status_history (request_id, from_status, to_status, changed_by)
    values (new.id, old.status, new.status, auth.uid());
  end if;
  return new;
end $$;
create trigger student_requests_status_history
after insert or update of status on public.student_requests
for each row execute function public.log_request_status();

-- ---------- audit log for admin changes ----------
create or replace function public.audit_change() returns trigger
language plpgsql security definer set search_path = public as $$
declare rid uuid; details jsonb;
begin
  rid := case when tg_op = 'DELETE' then old.id else new.id end;
  if tg_op = 'UPDATE' and tg_table_name = 'student_requests' then
    details := jsonb_build_object('from', to_jsonb(old)->>'status', 'to', to_jsonb(new)->>'status');
  end if;
  insert into public.audit_logs (actor_id, actor_email, action, table_name, record_id, details)
  values (
    auth.uid(),
    (select email from public.admin_users where id = auth.uid()),
    lower(tg_op),
    tg_table_name,
    rid,
    details
  );
  return null;
end $$;

do $$
declare t text;
begin
  foreach t in array array['admin_users','department_content','instructors','courses','classrooms','class_schedules',
    'schedule_exceptions','media_files','announcements','forms','opportunities','student_requests','system_settings']
  loop
    execute format('create trigger %I_audit after insert or update or delete on public.%I for each row execute function public.audit_change()', t, t);
  end loop;
end $$;

-- ---------- "last schedule update" freshness indicator ----------
create or replace function public.touch_schedule_updated() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  update public.system_settings set schedule_updated_at = now();
  return null;
end $$;
create trigger class_schedules_touch after insert or update or delete on public.class_schedules
for each statement execute function public.touch_schedule_updated();
create trigger schedule_exceptions_touch after insert or update or delete on public.schedule_exceptions
for each statement execute function public.touch_schedule_updated();

-- ---------- auto-archive expired announcements ----------
create or replace function public.archive_expired_announcements() returns int
language sql security definer set search_path = public as $$
  with u as (
    update public.announcements set status = 'archived'
    where status = 'published' and expires_at is not null and expires_at < now()
    returning 1
  ) select count(*)::int from u;
$$;
-- If pg_cron is enabled (Dashboard > Database > Extensions), schedule it:
--   select cron.schedule('archive-announcements', '*/15 * * * *', 'select public.archive_expired_announcements()');
-- The kiosk also hides expired items client-side, so nothing expired is ever shown.

-- ---------- public instructor view: hides email unless approved ----------
create view public.instructors_public with (security_invoker = false) as
select id, full_name_mn, full_name_en, title_mn, title_en, staff_type, specialization_mn, specialization_en,
       bio_mn, bio_en, research_mn, research_en, office, office_hours,
       case when email_public then email end as email, email_public, photo_url, active, created_at, updated_at
from public.instructors where active;
grant select on public.instructors_public to anon, authenticated;

-- ---------- RLS ----------
alter table public.admin_users enable row level security;
alter table public.department_content enable row level security;
alter table public.instructors enable row level security;
alter table public.courses enable row level security;
alter table public.classrooms enable row level security;
alter table public.class_schedules enable row level security;
alter table public.schedule_exceptions enable row level security;
alter table public.media_files enable row level security;
alter table public.announcements enable row level security;
alter table public.forms enable row level security;
alter table public.form_fields enable row level security;
alter table public.opportunities enable row level security;
alter table public.request_counters enable row level security;
alter table public.student_requests enable row level security;
alter table public.request_attachments enable row level security;
alter table public.request_status_history enable row level security;
alter table public.request_notes enable row level security;
alter table public.email_logs enable row level security;
alter table public.system_settings enable row level security;
alter table public.audit_logs enable row level security;

-- admin_users: admins see themselves + list; only super admins change it
create policy admin_users_read on public.admin_users for select to authenticated using (public.is_admin() or id = auth.uid());
create policy admin_users_write on public.admin_users for all to authenticated using (public.is_super_admin()) with check (public.is_super_admin());

-- public read policies (kiosk)
create policy dept_public_read on public.department_content for select to anon, authenticated using (published or public.is_admin());
create policy courses_public_read on public.courses for select to anon, authenticated using (true);
create policy classrooms_public_read on public.classrooms for select to anon, authenticated using (true);
create policy schedules_public_read on public.class_schedules for select to anon, authenticated using (true);
create policy exceptions_public_read on public.schedule_exceptions for select to anon, authenticated using (true);
create policy media_public_read on public.media_files for select to anon, authenticated
  using ((public_approved and status = 'active') or public.is_admin());
create policy announcements_public_read on public.announcements for select to anon, authenticated
  using ((status = 'published' and publish_at <= now() and (expires_at is null or expires_at > now())) or public.is_admin());
create policy opportunities_public_read on public.opportunities for select to anon, authenticated
  using (status = 'published' or public.is_admin());
create policy forms_public_read on public.forms for select to anon, authenticated
  using ((status = 'active' and (opens_at is null or opens_at <= now()) and (closes_at is null or closes_at > now())) or public.is_admin());
create policy form_fields_public_read on public.form_fields for select to anon, authenticated
  using (exists (select 1 from public.forms f where f.id = form_id)); -- visibility follows the parent form's policy
create policy settings_public_read on public.system_settings for select to anon, authenticated using (true);

-- instructors: raw table (with private emails) only for admins; kiosk uses instructors_public
create policy instructors_admin_read on public.instructors for select to authenticated using (public.is_admin());

-- admin write policies
do $$
declare t text;
begin
  foreach t in array array['department_content','instructors','courses','classrooms','class_schedules','schedule_exceptions',
    'media_files','announcements','forms','form_fields','opportunities']
  loop
    execute format('create policy %I_admin_write on public.%I for all to authenticated using (public.is_admin()) with check (public.is_admin())', t, t);
  end loop;
end $$;

create policy settings_super_write on public.system_settings for update to authenticated
  using (public.is_super_admin()) with check (public.is_super_admin());

-- requests & related: admins only. No anon policy at all = no anon access.
create policy requests_admin_read on public.student_requests for select to authenticated using (public.is_admin());
create policy requests_admin_update on public.student_requests for update to authenticated using (public.is_admin()) with check (public.is_admin());
create policy attachments_admin_read on public.request_attachments for select to authenticated using (public.is_admin());
create policy history_admin_read on public.request_status_history for select to authenticated using (public.is_admin());
create policy notes_admin_all on public.request_notes for all to authenticated using (public.is_admin()) with check (public.is_admin());
create policy email_logs_admin_read on public.email_logs for select to authenticated using (public.is_admin());
create policy audit_admin_read on public.audit_logs for select to authenticated using (public.is_admin());

-- ---------- storage buckets ----------
-- public-docs   : approved guidelines/posters/gallery (public read, admin write)
-- request-files : student uploads (private; anon may only INSERT, admins may read)
insert into storage.buckets (id, name, public, file_size_limit)
values ('public-docs', 'public-docs', true, 20971520),
       ('request-files', 'request-files', false, 10485760)
on conflict (id) do nothing;

create policy public_docs_admin_write on storage.objects for all to authenticated
  using (bucket_id = 'public-docs' and public.is_admin()) with check (bucket_id = 'public-docs' and public.is_admin());
create policy request_files_anon_insert on storage.objects for insert to anon, authenticated
  with check (bucket_id = 'request-files' and (storage.foldername(name))[1] = 'incoming');
create policy request_files_admin_read on storage.objects for select to authenticated
  using (bucket_id = 'request-files' and public.is_admin());
