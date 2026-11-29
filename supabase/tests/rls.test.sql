-- RLS, trigger and immutability tests. Run with: npm run db:test
begin;
select plan(20);

-- Two users (handle_new_user trigger creates profile + settings)
insert into auth.users (id, email, instance_id, aud, role)
values
  ('11111111-1111-1111-1111-111111111111', 'a@test.local', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated'),
  ('22222222-2222-2222-2222-222222222222', 'b@test.local', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated');

select is((select count(*)::int from public.profiles where id in ('11111111-1111-1111-1111-111111111111','22222222-2222-2222-2222-222222222222')), 2, 'profiles created by trigger');
select is((select followup_intervals from public.user_settings where user_id = '11111111-1111-1111-1111-111111111111'), '{3,5,7}'::int[], 'default follow-up intervals');

-- ---- act as user A
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"11111111-1111-1111-1111-111111111111","role":"authenticated"}', true);

insert into public.companies (id, name) values ('aaaaaaaa-0000-0000-0000-000000000001', 'Acme');
insert into public.jobs (id, company_id, title, status)
values ('aaaaaaaa-0000-0000-0000-000000000002', 'aaaaaaaa-0000-0000-0000-000000000001', 'Frontend Dev', 'saved');

select is((select count(*)::int from public.status_history where job_id = 'aaaaaaaa-0000-0000-0000-000000000002'), 1, 'initial status recorded');
select is((select applied_at from public.jobs where id = 'aaaaaaaa-0000-0000-0000-000000000002'), null::date, 'saved job has no applied_at');

select lives_ok(
  $$ select public.change_job_status('aaaaaaaa-0000-0000-0000-000000000002', 'applied', 'sent via site') $$,
  'owner can change status'
);
select is((select applied_at from public.jobs where id = 'aaaaaaaa-0000-0000-0000-000000000002'), current_date, 'applied_at set automatically');
select is(
  (select note from public.status_history where job_id = 'aaaaaaaa-0000-0000-0000-000000000002' and to_status = 'applied'),
  'sent via site', 'status note stored');
select is(
  (select from_status::text from public.status_history where job_id = 'aaaaaaaa-0000-0000-0000-000000000002' and to_status = 'applied'),
  'saved', 'previous status stored');

select throws_ok(
  $$ insert into public.status_history (user_id, job_id, to_status) values ('11111111-1111-1111-1111-111111111111', 'aaaaaaaa-0000-0000-0000-000000000002', 'offer') $$,
  '42501', null, 'users cannot forge history rows');

update public.status_history set note = 'tampered' where job_id = 'aaaaaaaa-0000-0000-0000-000000000002';
select is(
  (select count(*)::int from public.status_history where note = 'tampered'),
  0, 'history cannot be updated by the owner');

-- CV + snapshot
insert into public.cv_versions (id, name, language, storage_path, file_name, mime_type, size_bytes, sha256)
values ('aaaaaaaa-0000-0000-0000-000000000003', 'CV HE', 'he', '11111111-1111-1111-1111-111111111111/cv.pdf', 'cv.pdf', 'application/pdf', 100, repeat('a', 64));
insert into public.job_cv_snapshots (id, job_id, cv_version_id, version_name, language, storage_path, file_name, mime_type, size_bytes, sha256)
values ('aaaaaaaa-0000-0000-0000-000000000004', 'aaaaaaaa-0000-0000-0000-000000000002', 'aaaaaaaa-0000-0000-0000-000000000003', 'CV HE', 'he',
        '11111111-1111-1111-1111-111111111111/aaaaaaaa-0000-0000-0000-000000000002/s.pdf', 'cv.pdf', 'application/pdf', 100, repeat('a', 64));

select is((select count(*)::int from public.job_cv_snapshots where storage_path like '%/s.pdf' and false = false), 1, 'snapshot created');

-- No update policy: the update silently affects 0 rows under RLS
update public.job_cv_snapshots set file_name = 'hacked.pdf' where id = 'aaaaaaaa-0000-0000-0000-000000000004';
select is((select file_name from public.job_cv_snapshots where id = 'aaaaaaaa-0000-0000-0000-000000000004'), 'cv.pdf', 'snapshot cannot be updated by the owner');

delete from public.cv_versions where id = 'aaaaaaaa-0000-0000-0000-000000000003';
select is(
  (select cv_version_id from public.job_cv_snapshots where id = 'aaaaaaaa-0000-0000-0000-000000000004'),
  null::uuid, 'deleting the CV version keeps the snapshot (FK set null)');
select is(
  (select sha256 from public.job_cv_snapshots where id = 'aaaaaaaa-0000-0000-0000-000000000004'),
  repeat('a', 64), 'snapshot content metadata unchanged');

-- ---- act as user B
select set_config('request.jwt.claims', '{"sub":"22222222-2222-2222-2222-222222222222","role":"authenticated"}', true);

select is((select count(*)::int from public.jobs), 0, 'B cannot see A''s jobs');
select is((select count(*)::int from public.companies), 0, 'B cannot see A''s companies');
select is((select count(*)::int from public.job_cv_snapshots), 0, 'B cannot see A''s snapshots');

select throws_ok(
  $$ insert into public.jobs (company_id, title) values ('aaaaaaaa-0000-0000-0000-000000000001', 'stolen') $$,
  '42501', null, 'B cannot attach a job to A''s company');

select throws_ok(
  $$ select public.change_job_status('aaaaaaaa-0000-0000-0000-000000000002', 'rejected', null) $$,
  'P0002', null, 'B cannot change A''s job status');

-- ---- anonymous
reset role;
set local role anon;
select throws_ok($$ select count(*) from public.jobs $$, '42501', null, 'anon has no table access');

select * from finish();
rollback;
