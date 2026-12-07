-- ISMD CONNECT — core schema
-- All timestamps are timestamptz (stored in UTC). Display uses Asia/Ulaanbaatar.
-- Class times are local wall-clock times (time without time zone) in Asia/Ulaanbaatar.


-- ---------- helpers ----------
create or replace function public.set_updated_at() returns trigger
language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end $$;

-- ---------- admin users & roles ----------
create table public.admin_users (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null unique,
  full_name text not null default '',
  role text not null default 'admin' check (role in ('super_admin', 'admin')),
  active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ---------- department content ----------
create table public.department_content (
  id uuid primary key default gen_random_uuid(),
  section text not null check (section in ('about','history','vision','programs','structure','student_life','achievements','contact','location')),
  title_mn text not null,
  title_en text,
  body_mn text not null default '',
  body_en text,
  image_url text,
  sort_order int not null default 0,
  published boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index on public.department_content (section, sort_order);

-- ---------- instructors & courses ----------
create table public.instructors (
  id uuid primary key default gen_random_uuid(),
  full_name_mn text not null,
  full_name_en text,
  title_mn text not null default '',
  title_en text,
  staff_type text not null default 'academic' check (staff_type in ('head','academic','administrative')),
  specialization_mn text,
  specialization_en text,
  bio_mn text,
  bio_en text,
  research_mn text,
  research_en text,
  office text,
  office_hours text,
  email text,
  email_public boolean not null default false,
  photo_url text,
  active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index on public.instructors (full_name_mn);

create table public.courses (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  name_mn text not null,
  name_en text,
  description_mn text,
  description_en text,
  level text,
  semester text,
  instructor_id uuid references public.instructors(id) on delete set null,
  materials_url text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index on public.courses (instructor_id);

-- ---------- classrooms & timetable ----------
create table public.classrooms (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  name_mn text,
  name_en text,
  floor int,
  capacity int,
  unavailable boolean not null default false,
  unavailable_reason text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.class_schedules (
  id uuid primary key default gen_random_uuid(),
  course_id uuid not null references public.courses(id) on delete cascade,
  instructor_id uuid references public.instructors(id) on delete set null,
  classroom_id uuid not null references public.classrooms(id) on delete cascade,
  day_of_week int not null check (day_of_week between 1 and 7),
  start_time time not null,
  end_time time not null,
  valid_from date not null,
  valid_to date not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (end_time > start_time),
  check (valid_to >= valid_from)
);
create index on public.class_schedules (classroom_id, day_of_week);
create index on public.class_schedules (instructor_id);

create table public.schedule_exceptions (
  id uuid primary key default gen_random_uuid(),
  date date not null,
  kind text not null check (kind in ('cancelled','room_unavailable','holiday','one_time_class')),
  classroom_id uuid references public.classrooms(id) on delete cascade,
  schedule_id uuid references public.class_schedules(id) on delete cascade,
  course_id uuid references public.courses(id) on delete set null,
  instructor_id uuid references public.instructors(id) on delete set null,
  start_time time,
  end_time time,
  note_mn text,
  note_en text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index on public.schedule_exceptions (date);

-- ---------- files ----------
create table public.media_files (
  id uuid primary key default gen_random_uuid(),
  title_mn text not null,
  title_en text,
  description text,
  category text not null default 'other' check (category in ('guideline_internship','guideline_competition','guideline_event','poster','gallery','report','other')),
  storage_path text,       -- path inside the "public-docs" bucket
  url text,                -- or an external approved link
  mime_type text,
  public_approved boolean not null default false,
  status text not null default 'active' check (status in ('active','archived')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ---------- announcements & opportunities ----------
create table public.announcements (
  id uuid primary key default gen_random_uuid(),
  category text not null check (category in ('department','academic','opportunity','scholarship','internship','competition','event','deadline','admin')),
  title_mn text not null,
  title_en text,
  summary_mn text,
  summary_en text,
  body_mn text not null default '',
  body_en text,
  cover_url text,
  attachment_file_id uuid references public.media_files(id) on delete set null,
  registration_url text,
  publish_at timestamptz not null default now(),
  expires_at timestamptz,
  status text not null default 'draft' check (status in ('draft','published','archived')),
  important boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index on public.announcements (status, publish_at desc);

create table public.forms (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  kind text not null default 'custom' check (kind in ('custom','leave','meeting','internship_guideline','competition_guideline','general')),
  title_mn text not null,
  title_en text,
  description_mn text,
  description_en text,
  status text not null default 'draft' check (status in ('draft','active','closed')),
  opens_at timestamptz,
  closes_at timestamptz,
  max_submissions int check (max_submissions is null or max_submissions > 0),
  success_message_mn text,
  success_message_en text,
  send_confirmation boolean not null default true,
  notify_emails text[] not null default '{}',
  attachment_file_id uuid references public.media_files(id) on delete set null,
  icon text,
  show_on_home boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.form_fields (
  id uuid primary key default gen_random_uuid(),
  form_id uuid not null references public.forms(id) on delete cascade,
  key text not null check (key ~ '^[a-z][a-z0-9_]{0,39}$'),
  type text not null check (type in ('short_text','long_text','email','phone','student_id','select','radio','checkboxes','date','time','file','consent','info','instructor_select','guideline_select')),
  label_mn text not null,
  label_en text,
  help_mn text,
  help_en text,
  required boolean not null default false,
  options jsonb not null default '[]'::jsonb,
  sort_order int not null default 0,
  max_length int,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (form_id, key)
);
create index on public.form_fields (form_id, sort_order);

create table public.opportunities (
  id uuid primary key default gen_random_uuid(),
  type text not null check (type in ('scholarship','internship','exchange','job','competition','hackathon','conference','seminar','workshop','event')),
  scope text not null default 'domestic' check (scope in ('domestic','international')),
  title_mn text not null,
  title_en text,
  organization text,
  description_mn text not null default '',
  description_en text,
  eligibility_mn text,
  eligibility_en text,
  funding_mn text,
  funding_en text,
  required_docs_mn text,
  required_docs_en text,
  deadline timestamptz,
  start_date date,
  end_date date,
  location text,
  guideline_file_id uuid references public.media_files(id) on delete set null,
  application_url text,
  form_id uuid references public.forms(id) on delete set null,
  contact text,
  status text not null default 'draft' check (status in ('draft','published','archived')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index on public.opportunities (status, deadline);

-- ---------- requests (every kiosk submission) ----------
create table public.request_counters (
  year int primary key,
  last int not null default 0
);

create table public.student_requests (
  id uuid primary key default gen_random_uuid(),
  public_id text not null unique,
  form_id uuid not null references public.forms(id) on delete restrict,
  kind text not null,
  student_name text,
  student_code text,
  email text,
  data jsonb not null default '{}'::jsonb,
  status text not null default 'new' check (status in ('new','under_review','approved','rejected','completed','cancelled')),
  assigned_to uuid references public.admin_users(id) on delete set null,
  lang text not null default 'mn' check (lang in ('mn','en')),
  idempotency_key text not null unique,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index on public.student_requests (form_id, created_at desc);
create index on public.student_requests (status);
create index on public.student_requests (email, created_at desc);
create index on public.student_requests (lower(student_name));

create table public.request_attachments (
  id uuid primary key default gen_random_uuid(),
  request_id uuid not null references public.student_requests(id) on delete cascade,
  field_key text not null,
  storage_path text not null,
  file_name text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.request_status_history (
  id uuid primary key default gen_random_uuid(),
  request_id uuid not null references public.student_requests(id) on delete cascade,
  from_status text,
  to_status text not null,
  changed_by uuid,
  note text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index on public.request_status_history (request_id, created_at);

create table public.request_notes (
  id uuid primary key default gen_random_uuid(),
  request_id uuid not null references public.student_requests(id) on delete cascade,
  author_id uuid default auth.uid(),
  body text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ---------- email ----------
create table public.email_logs (
  id uuid primary key default gen_random_uuid(),
  request_id uuid references public.student_requests(id) on delete set null,
  to_email text not null,
  template text not null,
  subject text not null,
  html text not null,
  status text not null default 'queued' check (status in ('queued','sent','failed','not_sent_dev_mode')),
  provider_id text,
  error text,
  attempts int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index on public.email_logs (request_id);
create index on public.email_logs (status);

-- ---------- settings & audit ----------
create table public.system_settings (
  id uuid primary key default gen_random_uuid(),
  singleton boolean not null default true unique check (singleton),
  idle_warning_seconds int not null default 60 check (idle_warning_seconds between 10 and 600),
  idle_reset_seconds int not null default 90 check (idle_reset_seconds between 20 and 900),
  starting_soon_minutes int not null default 15,
  schedule_updated_at timestamptz,
  kiosk_notice_mn text,
  kiosk_notice_en text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (idle_reset_seconds > idle_warning_seconds)
);
insert into public.system_settings (singleton) values (true);

create table public.audit_logs (
  id uuid primary key default gen_random_uuid(),
  actor_id uuid,
  actor_email text,
  action text not null,
  table_name text not null,
  record_id uuid,
  details jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index on public.audit_logs (created_at desc);

-- updated_at triggers
do $$
declare t text;
begin
  foreach t in array array['admin_users','department_content','instructors','courses','classrooms','class_schedules',
    'schedule_exceptions','media_files','announcements','forms','form_fields','opportunities','student_requests',
    'request_notes','email_logs','system_settings']
  loop
    execute format('create trigger %I_updated_at before update on public.%I for each row execute function public.set_updated_at()', t, t);
  end loop;
end $$;
