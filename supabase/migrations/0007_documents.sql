-- ShiftSync Phase 7: Organisation documents (File Repository).
--
-- Files live in a private Storage bucket ("documents"), namespaced by
-- org id: <org_id>/<uuid>-<file name>. The documents table holds the
-- metadata. Everyone in the org can read; only holders of
-- documents.manage (admin/coordinator, plus super_admin) can add, edit
-- or delete. Downloads go through short-lived signed URLs.

create type public.document_type as enum ('form', 'policy', 'procedure', 'evidence', 'other');

create table public.documents (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.organisations (id),
  title text not null,
  description text,
  doc_type public.document_type not null default 'other',
  category text not null default 'General',
  version text not null default '1.0',
  storage_path text not null,
  file_name text not null,
  file_size bigint,
  mime_type text,
  uploaded_by uuid references public.profiles (id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index documents_org_id_idx on public.documents (org_id);

create trigger documents_set_updated_at
  before update on public.documents
  for each row execute function public.set_updated_at();

insert into public.role_permissions (role, permission) values
  ('super_admin', 'documents.manage'),
  ('admin', 'documents.manage'),
  ('coordinator', 'documents.manage');

alter table public.documents enable row level security;

create policy documents_select on public.documents
  for select
  using (
    (org_id = public.current_org() and public.current_role_name() in ('admin', 'coordinator', 'staff'))
    or public.current_role_name() = 'super_admin'
  );

create policy documents_write on public.documents
  for all
  using (
    (org_id = public.current_org() and public.has_permission(auth.uid(), 'documents.manage'))
    or public.current_role_name() = 'super_admin'
  )
  with check (
    (org_id = public.current_org() and public.has_permission(auth.uid(), 'documents.manage'))
    or public.current_role_name() = 'super_admin'
  );

-- ---------------------------------------------------------------------------
-- Storage bucket + policies (first path segment must be the caller's org id)
-- ---------------------------------------------------------------------------

insert into storage.buckets (id, name, public, file_size_limit)
values ('documents', 'documents', false, 26214400)
on conflict (id) do nothing;

create policy documents_objects_select on storage.objects
  for select to authenticated
  using (
    bucket_id = 'documents'
    and (storage.foldername(name))[1] = public.current_org()::text
    and public.current_role_name() in ('admin', 'coordinator', 'staff', 'super_admin')
  );

create policy documents_objects_insert on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'documents'
    and (storage.foldername(name))[1] = public.current_org()::text
    and public.has_permission(auth.uid(), 'documents.manage')
  );

create policy documents_objects_update on storage.objects
  for update to authenticated
  using (
    bucket_id = 'documents'
    and (storage.foldername(name))[1] = public.current_org()::text
    and public.has_permission(auth.uid(), 'documents.manage')
  );

create policy documents_objects_delete on storage.objects
  for delete to authenticated
  using (
    bucket_id = 'documents'
    and (storage.foldername(name))[1] = public.current_org()::text
    and public.has_permission(auth.uid(), 'documents.manage')
  );
