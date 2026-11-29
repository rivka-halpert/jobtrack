-- JobTrack core schema
-- Conventions: uuid PKs, user_id ownership on every row, created_at/updated_at,
-- RLS on every table with owner-only policies. See DATABASE.md.

-- ---------------------------------------------------------------------------
-- Enums
-- ---------------------------------------------------------------------------
create type public.job_status as enum (
  'saved', 'applied', 'waiting_response', 'application_received',
  'initial_contact', 'phone_interview', 'technical_interview',
  'additional_interview', 'home_assignment', 'final_interview',
  'waiting_decision', 'offer', 'rejected', 'withdrawn', 'closed'
);
create type public.work_arrangement as enum ('onsite', 'hybrid', 'remote');
create type public.cv_language as enum ('he', 'en');
create type public.reminder_type as enum ('follow_up', 'interview', 'task', 'custom');
create type public.reminder_status as enum ('pending', 'done', 'dismissed', 'cancelled');
create type public.email_status as enum ('pending', 'sent', 'skipped', 'failed');

-- ---------------------------------------------------------------------------
-- Shared helpers
-- ---------------------------------------------------------------------------
create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- ---------------------------------------------------------------------------
-- profiles + user_settings (1:1 with auth.users)
-- ---------------------------------------------------------------------------
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  full_name text check (char_length(full_name) <= 200),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.user_settings (
  user_id uuid primary key references auth.users (id) on delete cascade,
  locale text not null default 'he' check (locale in ('he', 'en')),
  timezone text not null default 'Asia/Jerusalem' check (char_length(timezone) <= 64),
  followup_intervals integer[] not null default '{3,5,7}'
    check (
      cardinality(followup_intervals) between 1 and 10
      and 1 <= all (followup_intervals)
      and 90 >= all (followup_intervals)
    ),
  followup_auto_create boolean not null default true,
  email_notifications boolean not null default true,
  notify_followups boolean not null default true,
  notify_interviews boolean not null default true,
  notify_overdue_tasks boolean not null default true,
  notify_custom boolean not null default true,
  interview_reminder_hours integer not null default 24 check (interview_reminder_hours between 1 and 168),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, full_name)
  values (new.id, coalesce(new.raw_user_meta_data ->> 'full_name', null))
  on conflict (id) do nothing;
  insert into public.user_settings (user_id) values (new.id)
  on conflict (user_id) do nothing;
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ---------------------------------------------------------------------------
-- companies
-- ---------------------------------------------------------------------------
create table public.companies (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  name text not null check (char_length(btrim(name)) between 1 and 200),
  website text check (char_length(website) <= 500),
  industry text check (char_length(industry) <= 120),
  address text check (char_length(address) <= 300),
  phone text check (char_length(phone) <= 50),
  email text check (char_length(email) <= 254),
  notes text check (char_length(notes) <= 10000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create unique index companies_user_name_key on public.companies (user_id, lower(btrim(name)));

-- ---------------------------------------------------------------------------
-- contacts
-- ---------------------------------------------------------------------------
create table public.contacts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  company_id uuid references public.companies (id) on delete set null,
  full_name text not null check (char_length(btrim(full_name)) between 1 and 200),
  position text check (char_length(position) <= 200),
  email text check (char_length(email) <= 254),
  phone text check (char_length(phone) <= 50),
  linkedin_url text check (char_length(linkedin_url) <= 500),
  notes text check (char_length(notes) <= 10000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index contacts_user_idx on public.contacts (user_id, full_name);
create index contacts_company_idx on public.contacts (company_id);

-- ---------------------------------------------------------------------------
-- cv_versions
-- ---------------------------------------------------------------------------
create table public.cv_versions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  name text not null check (char_length(btrim(name)) between 1 and 120),
  language public.cv_language not null default 'he',
  category text check (char_length(category) <= 120),
  tags text[] not null default '{}' check (cardinality(tags) <= 20),
  description text check (char_length(description) <= 2000),
  storage_path text not null unique,
  file_name text not null check (char_length(file_name) <= 255),
  mime_type text not null,
  size_bytes integer not null check (size_bytes > 0 and size_bytes <= 10485760),
  sha256 text not null check (sha256 ~ '^[0-9a-f]{64}$'),
  is_default boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index cv_versions_user_idx on public.cv_versions (user_id, created_at desc);
create unique index cv_versions_one_default on public.cv_versions (user_id) where is_default;

-- ---------------------------------------------------------------------------
-- jobs
-- ---------------------------------------------------------------------------
create table public.jobs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  company_id uuid not null references public.companies (id) on delete restrict,
  title text not null check (char_length(btrim(title)) between 1 and 200),
  description text check (char_length(description) <= 50000),
  requirements text check (char_length(requirements) <= 20000),
  location text check (char_length(location) <= 200),
  work_arrangement public.work_arrangement,
  salary_min numeric(12, 2) check (salary_min >= 0),
  salary_max numeric(12, 2) check (salary_max >= 0),
  salary_currency text not null default 'ILS' check (salary_currency ~ '^[A-Z]{3}$'),
  salary_period text not null default 'month' check (salary_period in ('hour', 'month', 'year')),
  source text not null default 'other' check (source in (
    'linkedin', 'company_website', 'job_board', 'referral', 'recruiter',
    'facebook', 'alljobs', 'drushim', 'indeed', 'glassdoor', 'other'
  )),
  source_detail text check (char_length(source_detail) <= 200),
  url text check (char_length(url) <= 2000),
  url_normalized text check (char_length(url_normalized) <= 2000),
  category text check (char_length(category) <= 120),
  published_at date,
  applied_at date,
  status public.job_status not null default 'saved',
  status_changed_at timestamptz not null default now(),
  notes text check (char_length(notes) <= 20000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint jobs_salary_range check (salary_min is null or salary_max is null or salary_min <= salary_max)
);
create index jobs_user_status_idx on public.jobs (user_id, status);
create index jobs_user_updated_idx on public.jobs (user_id, updated_at desc);
create index jobs_user_applied_idx on public.jobs (user_id, applied_at);
create index jobs_company_idx on public.jobs (company_id);
create index jobs_user_url_idx on public.jobs (user_id, url_normalized) where url_normalized is not null;

-- job <-> contact assignments
create table public.job_contacts (
  job_id uuid not null references public.jobs (id) on delete cascade,
  contact_id uuid not null references public.contacts (id) on delete cascade,
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (job_id, contact_id)
);
create index job_contacts_contact_idx on public.job_contacts (contact_id);
create index job_contacts_user_idx on public.job_contacts (user_id);

-- ---------------------------------------------------------------------------
-- job_cv_snapshots (immutable copy of the exact CV sent for a job)
-- ---------------------------------------------------------------------------
create table public.job_cv_snapshots (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  job_id uuid not null references public.jobs (id) on delete cascade,
  cv_version_id uuid references public.cv_versions (id) on delete set null,
  version_name text not null,
  language public.cv_language not null,
  storage_path text not null unique,
  file_name text not null,
  mime_type text not null,
  size_bytes integer not null,
  sha256 text not null check (sha256 ~ '^[0-9a-f]{64}$'),
  created_at timestamptz not null default now()
);
create index job_cv_snapshots_job_idx on public.job_cv_snapshots (job_id, created_at desc);
create index job_cv_snapshots_cv_idx on public.job_cv_snapshots (cv_version_id);
create index job_cv_snapshots_user_idx on public.job_cv_snapshots (user_id);

create or replace function public.prevent_snapshot_update()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  -- Only allowed change: cv_version_id -> NULL (source version deleted).
  if new.id <> old.id
    or new.user_id <> old.user_id
    or new.job_id <> old.job_id
    or new.version_name <> old.version_name
    or new.language <> old.language
    or new.storage_path <> old.storage_path
    or new.file_name <> old.file_name
    or new.mime_type <> old.mime_type
    or new.size_bytes <> old.size_bytes
    or new.sha256 <> old.sha256
    or new.created_at <> old.created_at
    or (new.cv_version_id is not null and new.cv_version_id is distinct from old.cv_version_id)
  then
    raise exception 'job_cv_snapshots rows are immutable' using errcode = '42501';
  end if;
  return new;
end;
$$;
create trigger job_cv_snapshots_immutable
  before update on public.job_cv_snapshots
  for each row execute function public.prevent_snapshot_update();

-- ---------------------------------------------------------------------------
-- status_history (append-only, written by trigger)
-- ---------------------------------------------------------------------------
create table public.status_history (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  job_id uuid not null references public.jobs (id) on delete cascade,
  from_status public.job_status,
  to_status public.job_status not null,
  note text check (char_length(note) <= 2000),
  changed_at timestamptz not null default now()
);
create index status_history_job_idx on public.status_history (job_id, changed_at);
create index status_history_user_idx on public.status_history (user_id, changed_at);

create or replace function public.reject_update()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  raise exception '% rows are immutable', tg_table_name using errcode = '42501';
end;
$$;
create trigger status_history_immutable
  before update on public.status_history
  for each row execute function public.reject_update();

-- jobs: maintain status_changed_at / applied_at
create or replace function public.jobs_before_write()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if tg_op = 'INSERT' then
    new.status_changed_at = now();
    if new.applied_at is null and new.status not in ('saved', 'withdrawn', 'closed') then
      new.applied_at = current_date;
    end if;
  elsif new.status is distinct from old.status then
    new.status_changed_at = now();
    if new.applied_at is null and old.status = 'saved'
       and new.status not in ('saved', 'withdrawn', 'closed') then
      new.applied_at = current_date;
    end if;
  end if;
  return new;
end;
$$;
create trigger jobs_before_write
  before insert or update on public.jobs
  for each row execute function public.jobs_before_write();

-- jobs: record status history (note comes from change_job_status via a txn-local setting)
create or replace function public.jobs_record_status()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_note text := nullif(current_setting('jobtrack.status_note', true), '');
begin
  if tg_op = 'INSERT' then
    insert into public.status_history (user_id, job_id, from_status, to_status, note, changed_at)
    values (new.user_id, new.id, null, new.status, v_note, new.status_changed_at);
  elsif new.status is distinct from old.status then
    insert into public.status_history (user_id, job_id, from_status, to_status, note, changed_at)
    values (new.user_id, new.id, old.status, new.status, v_note, new.status_changed_at);
  end if;
  return null;
end;
$$;
create trigger jobs_record_status
  after insert or update of status on public.jobs
  for each row execute function public.jobs_record_status();

-- Atomic status change with optional note (security invoker => RLS applies)
create or replace function public.change_job_status(
  p_job_id uuid,
  p_status public.job_status,
  p_note text default null
)
returns public.jobs
language plpgsql
set search_path = ''
as $$
declare
  v_job public.jobs;
begin
  if p_note is not null and char_length(p_note) > 2000 then
    raise exception 'note too long' using errcode = '22001';
  end if;
  perform set_config('jobtrack.status_note', coalesce(p_note, ''), true);
  update public.jobs set status = p_status where id = p_job_id
  returning * into v_job;
  perform set_config('jobtrack.status_note', '', true);
  if v_job.id is null then
    raise exception 'job not found' using errcode = 'P0002';
  end if;
  return v_job;
end;
$$;

-- ---------------------------------------------------------------------------
-- interviews, questions, documents
-- ---------------------------------------------------------------------------
create table public.interviews (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  job_id uuid not null references public.jobs (id) on delete cascade,
  interview_type text not null default 'video' check (interview_type in (
    'phone', 'video', 'onsite', 'technical', 'hr', 'home_assignment', 'panel', 'other'
  )),
  stage text check (char_length(stage) <= 120),
  scheduled_at timestamptz not null,
  duration_minutes integer check (duration_minutes between 5 and 600),
  interviewer_name text check (char_length(interviewer_name) <= 200),
  interviewer_position text check (char_length(interviewer_position) <= 200),
  location text check (char_length(location) <= 300),
  meeting_url text check (char_length(meeting_url) <= 2000),
  preparation_notes text check (char_length(preparation_notes) <= 20000),
  feedback text check (char_length(feedback) <= 20000),
  improvement_points text check (char_length(improvement_points) <= 20000),
  next_steps text check (char_length(next_steps) <= 5000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index interviews_job_idx on public.interviews (job_id, scheduled_at);
create index interviews_user_time_idx on public.interviews (user_id, scheduled_at);

create table public.interview_questions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  interview_id uuid not null references public.interviews (id) on delete cascade,
  question text not null check (char_length(btrim(question)) between 1 and 2000),
  answer text check (char_length(answer) <= 10000),
  position integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index interview_questions_interview_idx on public.interview_questions (interview_id, position);
create index interview_questions_user_idx on public.interview_questions (user_id);

create table public.interview_documents (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  interview_id uuid not null references public.interviews (id) on delete cascade,
  storage_path text not null unique,
  file_name text not null check (char_length(file_name) <= 255),
  mime_type text not null,
  size_bytes integer not null check (size_bytes > 0 and size_bytes <= 10485760),
  created_at timestamptz not null default now()
);
create index interview_documents_interview_idx on public.interview_documents (interview_id);
create index interview_documents_user_idx on public.interview_documents (user_id);

-- ---------------------------------------------------------------------------
-- tasks, reminders, notifications
-- ---------------------------------------------------------------------------
create table public.tasks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  job_id uuid references public.jobs (id) on delete cascade,
  title text not null check (char_length(btrim(title)) between 1 and 300),
  description text check (char_length(description) <= 5000),
  due_at timestamptz,
  completed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index tasks_user_open_idx on public.tasks (user_id, due_at) where completed_at is null;
create index tasks_job_idx on public.tasks (job_id);

create table public.reminders (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  job_id uuid references public.jobs (id) on delete cascade,
  interview_id uuid references public.interviews (id) on delete cascade,
  type public.reminder_type not null,
  title text not null check (char_length(btrim(title)) between 1 and 300),
  message text check (char_length(message) <= 5000),
  due_at timestamptz not null,
  offset_days integer check (offset_days between 1 and 90),
  status public.reminder_status not null default 'pending',
  completed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index reminders_user_due_idx on public.reminders (user_id, status, due_at);
create index reminders_job_idx on public.reminders (job_id);
create index reminders_interview_idx on public.reminders (interview_id);
create unique index reminders_followup_unique
  on public.reminders (job_id, offset_days)
  where type = 'follow_up' and status = 'pending';

create table public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  type text not null check (type in ('follow_up', 'interview', 'task_overdue', 'custom', 'system')),
  title text not null check (char_length(title) <= 300),
  body text check (char_length(body) <= 2000),
  link text check (link is null or (link like '/%' and link not like '//%')),
  dedupe_key text not null check (char_length(dedupe_key) <= 200),
  reminder_id uuid references public.reminders (id) on delete set null,
  read_at timestamptz,
  email_status public.email_status not null default 'pending',
  emailed_at timestamptz,
  created_at timestamptz not null default now(),
  unique (user_id, dedupe_key)
);
create index notifications_user_idx on public.notifications (user_id, created_at desc);
create index notifications_unread_idx on public.notifications (user_id) where read_at is null;
create index notifications_email_idx on public.notifications (email_status) where email_status = 'pending';
create index notifications_reminder_idx on public.notifications (reminder_id);

-- ---------------------------------------------------------------------------
-- audit_logs (append-only)
-- ---------------------------------------------------------------------------
create table public.audit_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  action text not null check (char_length(action) <= 100),
  entity text check (char_length(entity) <= 100),
  entity_id uuid,
  metadata jsonb not null default '{}' check (pg_column_size(metadata) <= 4096),
  created_at timestamptz not null default now()
);
create index audit_logs_user_idx on public.audit_logs (user_id, created_at desc);
create trigger audit_logs_immutable
  before update on public.audit_logs
  for each row execute function public.reject_update();

-- ---------------------------------------------------------------------------
-- updated_at triggers
-- ---------------------------------------------------------------------------
do $$
declare t text;
begin
  foreach t in array array[
    'profiles', 'user_settings', 'companies', 'contacts', 'cv_versions', 'jobs',
    'interviews', 'interview_questions', 'tasks', 'reminders'
  ] loop
    execute format(
      'create trigger %I before update on public.%I for each row execute function public.set_updated_at()',
      t || '_set_updated_at', t
    );
  end loop;
end;
$$;

-- ---------------------------------------------------------------------------
-- Row Level Security
-- ---------------------------------------------------------------------------
-- Ownership helpers (security invoker: they only "see" rows RLS already allows)
create or replace function public.owns_company(p_id uuid) returns boolean
language sql stable set search_path = '' as $$
  select p_id is null or exists (select 1 from public.companies where id = p_id and user_id = (select auth.uid()));
$$;
create or replace function public.owns_job(p_id uuid) returns boolean
language sql stable set search_path = '' as $$
  select p_id is null or exists (select 1 from public.jobs where id = p_id and user_id = (select auth.uid()));
$$;
create or replace function public.owns_interview(p_id uuid) returns boolean
language sql stable set search_path = '' as $$
  select p_id is null or exists (select 1 from public.interviews where id = p_id and user_id = (select auth.uid()));
$$;
create or replace function public.owns_contact(p_id uuid) returns boolean
language sql stable set search_path = '' as $$
  select p_id is null or exists (select 1 from public.contacts where id = p_id and user_id = (select auth.uid()));
$$;
create or replace function public.owns_cv(p_id uuid) returns boolean
language sql stable set search_path = '' as $$
  select p_id is null or exists (select 1 from public.cv_versions where id = p_id and user_id = (select auth.uid()));
$$;

alter table public.profiles enable row level security;
alter table public.user_settings enable row level security;
alter table public.companies enable row level security;
alter table public.contacts enable row level security;
alter table public.cv_versions enable row level security;
alter table public.jobs enable row level security;
alter table public.job_contacts enable row level security;
alter table public.job_cv_snapshots enable row level security;
alter table public.status_history enable row level security;
alter table public.interviews enable row level security;
alter table public.interview_questions enable row level security;
alter table public.interview_documents enable row level security;
alter table public.tasks enable row level security;
alter table public.reminders enable row level security;
alter table public.notifications enable row level security;
alter table public.audit_logs enable row level security;

-- profiles
create policy "profiles_select_own" on public.profiles for select to authenticated
  using ((select auth.uid()) = id);
create policy "profiles_update_own" on public.profiles for update to authenticated
  using ((select auth.uid()) = id) with check ((select auth.uid()) = id);

-- user_settings
create policy "settings_select_own" on public.user_settings for select to authenticated
  using ((select auth.uid()) = user_id);
create policy "settings_update_own" on public.user_settings for update to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

-- Generic owner policies for simple tables
do $$
declare t text;
begin
  foreach t in array array['companies', 'cv_versions', 'tasks', 'notifications'] loop
    execute format('create policy %I on public.%I for select to authenticated using ((select auth.uid()) = user_id)', t || '_select_own', t);
    execute format('create policy %I on public.%I for delete to authenticated using ((select auth.uid()) = user_id)', t || '_delete_own', t);
  end loop;
end;
$$;

create policy "companies_insert_own" on public.companies for insert to authenticated
  with check ((select auth.uid()) = user_id);
create policy "companies_update_own" on public.companies for update to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

create policy "cv_versions_insert_own" on public.cv_versions for insert to authenticated
  with check ((select auth.uid()) = user_id);
create policy "cv_versions_update_own" on public.cv_versions for update to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

create policy "tasks_insert_own" on public.tasks for insert to authenticated
  with check ((select auth.uid()) = user_id and public.owns_job(job_id));
create policy "tasks_update_own" on public.tasks for update to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id and public.owns_job(job_id));

create policy "notifications_insert_own" on public.notifications for insert to authenticated
  with check ((select auth.uid()) = user_id);
create policy "notifications_update_own" on public.notifications for update to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

-- contacts
create policy "contacts_select_own" on public.contacts for select to authenticated
  using ((select auth.uid()) = user_id);
create policy "contacts_insert_own" on public.contacts for insert to authenticated
  with check ((select auth.uid()) = user_id and public.owns_company(company_id));
create policy "contacts_update_own" on public.contacts for update to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id and public.owns_company(company_id));
create policy "contacts_delete_own" on public.contacts for delete to authenticated
  using ((select auth.uid()) = user_id);

-- jobs
create policy "jobs_select_own" on public.jobs for select to authenticated
  using ((select auth.uid()) = user_id);
create policy "jobs_insert_own" on public.jobs for insert to authenticated
  with check ((select auth.uid()) = user_id and public.owns_company(company_id));
create policy "jobs_update_own" on public.jobs for update to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id and public.owns_company(company_id));
create policy "jobs_delete_own" on public.jobs for delete to authenticated
  using ((select auth.uid()) = user_id);

-- job_contacts
create policy "job_contacts_select_own" on public.job_contacts for select to authenticated
  using ((select auth.uid()) = user_id);
create policy "job_contacts_insert_own" on public.job_contacts for insert to authenticated
  with check ((select auth.uid()) = user_id and public.owns_job(job_id) and public.owns_contact(contact_id));
create policy "job_contacts_delete_own" on public.job_contacts for delete to authenticated
  using ((select auth.uid()) = user_id);

-- job_cv_snapshots: insert + read only (immutable)
create policy "snapshots_select_own" on public.job_cv_snapshots for select to authenticated
  using ((select auth.uid()) = user_id);
create policy "snapshots_insert_own" on public.job_cv_snapshots for insert to authenticated
  with check ((select auth.uid()) = user_id and public.owns_job(job_id) and public.owns_cv(cv_version_id));

-- status_history: read only for users (written by security-definer trigger)
create policy "status_history_select_own" on public.status_history for select to authenticated
  using ((select auth.uid()) = user_id);

-- interviews
create policy "interviews_select_own" on public.interviews for select to authenticated
  using ((select auth.uid()) = user_id);
create policy "interviews_insert_own" on public.interviews for insert to authenticated
  with check ((select auth.uid()) = user_id and public.owns_job(job_id));
create policy "interviews_update_own" on public.interviews for update to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id and public.owns_job(job_id));
create policy "interviews_delete_own" on public.interviews for delete to authenticated
  using ((select auth.uid()) = user_id);

-- interview_questions
create policy "iq_select_own" on public.interview_questions for select to authenticated
  using ((select auth.uid()) = user_id);
create policy "iq_insert_own" on public.interview_questions for insert to authenticated
  with check ((select auth.uid()) = user_id and public.owns_interview(interview_id));
create policy "iq_update_own" on public.interview_questions for update to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id and public.owns_interview(interview_id));
create policy "iq_delete_own" on public.interview_questions for delete to authenticated
  using ((select auth.uid()) = user_id);

-- interview_documents
create policy "idoc_select_own" on public.interview_documents for select to authenticated
  using ((select auth.uid()) = user_id);
create policy "idoc_insert_own" on public.interview_documents for insert to authenticated
  with check ((select auth.uid()) = user_id and public.owns_interview(interview_id));
create policy "idoc_delete_own" on public.interview_documents for delete to authenticated
  using ((select auth.uid()) = user_id);

-- reminders
create policy "reminders_select_own" on public.reminders for select to authenticated
  using ((select auth.uid()) = user_id);
create policy "reminders_insert_own" on public.reminders for insert to authenticated
  with check ((select auth.uid()) = user_id and public.owns_job(job_id) and public.owns_interview(interview_id));
create policy "reminders_update_own" on public.reminders for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id and public.owns_job(job_id) and public.owns_interview(interview_id));
create policy "reminders_delete_own" on public.reminders for delete to authenticated
  using ((select auth.uid()) = user_id);

-- audit_logs: insert + read only
create policy "audit_select_own" on public.audit_logs for select to authenticated
  using ((select auth.uid()) = user_id);
create policy "audit_insert_own" on public.audit_logs for insert to authenticated
  with check ((select auth.uid()) = user_id);

-- Least privilege: anon gets nothing on app tables
revoke all on all tables in schema public from anon;
revoke execute on function public.change_job_status(uuid, public.job_status, text) from anon, public;
grant execute on function public.change_job_status(uuid, public.job_status, text) to authenticated;
