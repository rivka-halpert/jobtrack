-- Private storage buckets. Object keys always start with "<user_id>/".
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values
  ('cvs', 'cvs', false, 10485760, array[
    'application/pdf',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
  ]),
  ('cv-snapshots', 'cv-snapshots', false, 10485760, array[
    'application/pdf',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
  ]),
  ('interview-docs', 'interview-docs', false, 10485760, array[
    'application/pdf',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    'image/png',
    'image/jpeg',
    'text/plain'
  ])
on conflict (id) do nothing;

-- Owner can read / upload / delete inside their own folder.
create policy "jt_storage_select_own" on storage.objects for select to authenticated
  using (
    bucket_id in ('cvs', 'cv-snapshots', 'interview-docs')
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

create policy "jt_storage_insert_own" on storage.objects for insert to authenticated
  with check (
    bucket_id in ('cvs', 'cv-snapshots', 'interview-docs')
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

create policy "jt_storage_delete_own" on storage.objects for delete to authenticated
  using (
    bucket_id in ('cvs', 'cv-snapshots', 'interview-docs')
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

-- Updates (overwrites) allowed only for mutable buckets; snapshots are never overwritten.
create policy "jt_storage_update_own" on storage.objects for update to authenticated
  using (
    bucket_id in ('cvs', 'interview-docs')
    and (storage.foldername(name))[1] = (select auth.uid())::text
  )
  with check (
    bucket_id in ('cvs', 'interview-docs')
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );
