-- ShiftSync Phase 0: foundation schema, RBAC plumbing, and RLS.
--
-- NOTE: this file originally required a manual dashboard step (enabling a
-- Custom Access Token Auth Hook pointing at custom_access_token_hook below).
-- That dependency was removed in 0006_drop_auth_hook_dependency.sql — no
-- dashboard configuration is needed. custom_access_token_hook is defined
-- here but unused; kept in case a later phase wants it.

create extension if not exists pgcrypto;

-- ---------------------------------------------------------------------------
-- Enums
-- ---------------------------------------------------------------------------

create type public.user_role as enum (
  'super_admin',
  'admin',
  'coordinator',
  'staff',
  'participant'
);

create type public.org_status as enum ('pending', 'approved', 'rejected');

-- ---------------------------------------------------------------------------
-- Tables
-- ---------------------------------------------------------------------------

create table public.organisations (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  status public.org_status not null default 'pending',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  org_id uuid references public.organisations (id),
  role public.user_role not null default 'participant',
  email text not null,
  full_name text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index profiles_org_id_idx on public.profiles (org_id);

-- Mirrors lib/rbac/policy.ts's ROLE_PERMISSIONS map so the app layer and the
-- database layer can't drift apart. When a later phase adds a capability to
-- one, add the matching row/entry to the other.
create table public.role_permissions (
  role public.user_role not null,
  permission text not null,
  primary key (role, permission)
);

insert into public.role_permissions (role, permission) values
  ('super_admin', 'organisations.manage'),
  ('super_admin', 'users.manage'),
  ('admin', 'organisations.manage'),
  ('admin', 'users.manage');

-- ---------------------------------------------------------------------------
-- updated_at maintenance
-- ---------------------------------------------------------------------------

create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger organisations_set_updated_at
  before update on public.organisations
  for each row execute function public.set_updated_at();

create trigger profiles_set_updated_at
  before update on public.profiles
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- New-user provisioning
--
-- Self-serve sign-up (no `invited_org_id` in user metadata): creates a new
-- pending organisation and makes the signing-up user its admin. Invited
-- sign-up (metadata carries `invited_org_id`/`invited_role`, set by an
-- invite-flow built in a later phase): links the user straight into an
-- existing organisation instead.
-- ---------------------------------------------------------------------------

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = public
as $$
declare
  meta jsonb := coalesce(new.raw_user_meta_data, '{}'::jsonb);
  target_org_id uuid;
  target_role public.user_role;
begin
  if meta ? 'invited_org_id' then
    target_org_id := (meta ->> 'invited_org_id')::uuid;
    target_role := coalesce((meta ->> 'invited_role')::public.user_role, 'staff');
  else
    insert into public.organisations (name, status)
    values (coalesce(meta ->> 'org_name', 'New Organisation'), 'pending')
    returning id into target_org_id;
    target_role := 'admin';
  end if;

  insert into public.profiles (id, org_id, role, email, full_name)
  values (new.id, target_org_id, target_role, new.email, meta ->> 'full_name');

  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ---------------------------------------------------------------------------
-- Auth hook: stamp role/org_id into the JWT at token-mint time so RLS and
-- Next.js middleware can read them without a DB round trip. Wire this up in
-- Supabase Dashboard -> Authentication -> Hooks (see note at top of file).
-- ---------------------------------------------------------------------------

create or replace function public.custom_access_token_hook(event jsonb)
returns jsonb
language plpgsql
stable
as $$
declare
  claims jsonb;
  profile_row record;
begin
  select role, org_id into profile_row
  from public.profiles
  where id = (event ->> 'user_id')::uuid;

  claims := event -> 'claims';

  if profile_row is not null then
    claims := jsonb_set(claims, '{role}', to_jsonb(profile_row.role::text));
    claims := jsonb_set(claims, '{org_id}', to_jsonb(profile_row.org_id::text));
  end if;

  event := jsonb_set(event, '{claims}', claims);
  return event;
end;
$$;

grant execute on function public.custom_access_token_hook to supabase_auth_admin;
revoke execute on function public.custom_access_token_hook from authenticated, anon, public;

-- ---------------------------------------------------------------------------
-- RLS helper functions
-- ---------------------------------------------------------------------------

create or replace function public.current_org()
returns uuid
language sql stable
as $$
  select nullif(auth.jwt() ->> 'org_id', '')::uuid
$$;

create or replace function public.current_role_name()
returns text
language sql stable
as $$
  select auth.jwt() ->> 'role'
$$;

create or replace function public.has_permission(p_uid uuid, p_permission text)
returns boolean
language sql stable
as $$
  select exists (
    select 1 from public.profiles pr where pr.id = p_uid and pr.role = 'super_admin'
  ) or exists (
    select 1
    from public.profiles pr
    join public.role_permissions rp on rp.role = pr.role
    where pr.id = p_uid and rp.permission = p_permission
  )
$$;

-- ---------------------------------------------------------------------------
-- Row Level Security
--
-- Note: rows accessed via the Supabase service-role key bypass RLS entirely
-- (Supabase's default behaviour) — that's the intended path for cron jobs
-- and webhook handlers, so no service-role branch is needed in these policies.
-- ---------------------------------------------------------------------------

alter table public.organisations enable row level security;
alter table public.profiles enable row level security;
alter table public.role_permissions enable row level security;

create policy organisations_select on public.organisations
  for select
  using (
    id = public.current_org()
    or public.current_role_name() = 'super_admin'
  );

create policy organisations_update on public.organisations
  for update
  using (
    (id = public.current_org() and public.has_permission(auth.uid(), 'organisations.manage'))
    or public.current_role_name() = 'super_admin'
  );

create policy profiles_select on public.profiles
  for select
  using (
    id = auth.uid()
    or org_id = public.current_org()
    or public.current_role_name() = 'super_admin'
  );

create policy profiles_update_self on public.profiles
  for update
  using (id = auth.uid());

create policy role_permissions_select on public.role_permissions
  for select
  using (auth.role() = 'authenticated');
