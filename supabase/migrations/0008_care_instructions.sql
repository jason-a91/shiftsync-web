-- ShiftSync: Care instructions.
--
-- Supervisors (admin role, plus super_admin) write standing instructions for
-- each participant's plan. Support workers and therapy assistants who are
-- allocated to that participant can read the published instructions and
-- acknowledge each version.
--
-- "Allocated" means either an explicit participant_staff_access row, or a
-- non-cancelled shift (as primary or backup worker) dated within the last
-- 14 days or in the future. It is computed in a SECURITY DEFINER helper so
-- policies never re-enter the participants/participant_staff_access RLS
-- cycle that migration 0005 had to break.

create type public.instruction_audience as enum ('all', 'support_worker', 'therapy_assistant');
create type public.instruction_status as enum ('draft', 'published');

create table public.care_instructions (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.organisations (id),
  participant_id uuid not null references public.participants (id) on delete cascade,
  -- Copy of the participant's name, refreshed on every save. Staff can only
  -- read participants through participant_staff_access, so a worker allocated
  -- by shift alone couldn't otherwise see whose plan they are reading.
  participant_name text not null default '',
  title text not null,
  body text not null default '',
  -- Display label: who the instruction is written for. Visibility itself is
  -- decided by allocation, not by this value.
  audience public.instruction_audience not null default 'all',
  status public.instruction_status not null default 'draft',
  -- Bumped each time a previously published instruction is re-published,
  -- so workers must acknowledge the new wording.
  version integer not null default 1,
  review_date date,
  published_at timestamptz,
  created_by uuid references public.profiles (id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index care_instructions_org_id_idx on public.care_instructions (org_id);
create index care_instructions_participant_id_idx on public.care_instructions (participant_id);

create trigger care_instructions_set_updated_at
  before update on public.care_instructions
  for each row execute function public.set_updated_at();

create table public.care_instruction_acknowledgements (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.organisations (id),
  instruction_id uuid not null references public.care_instructions (id) on delete cascade,
  profile_id uuid not null references public.profiles (id) on delete cascade,
  version integer not null,
  acknowledged_at timestamptz not null default now(),
  unique (instruction_id, profile_id, version)
);

create index care_instruction_acks_instruction_idx
  on public.care_instruction_acknowledgements (instruction_id);

insert into public.role_permissions (role, permission) values
  ('super_admin', 'instructions.manage'),
  ('admin', 'instructions.manage');

create or replace function public.is_allocated_to_participant(p_participant uuid)
returns boolean
language sql stable
security definer
set search_path = public
as $$
  select
    exists (
      select 1 from public.participant_staff_access psa
      where psa.participant_id = p_participant and psa.profile_id = auth.uid()
    )
    or exists (
      select 1
      from public.shift_assignments sa
      join public.support_workers sw
        on sw.id in (sa.support_worker_id, sa.backup_support_worker_id)
      where sa.participant_id = p_participant
        and sw.profile_id = auth.uid()
        and sa.shift_date >= current_date - 14
        and sa.status <> 'cancelled'
    )
$$;

alter table public.care_instructions enable row level security;
alter table public.care_instruction_acknowledgements enable row level security;

create policy care_instructions_select on public.care_instructions
  for select
  using (
    (
      org_id = public.current_org()
      and (
        public.has_permission(auth.uid(), 'instructions.manage')
        or (status = 'published' and public.is_allocated_to_participant(participant_id))
      )
    )
    or public.current_role_name() = 'super_admin'
  );

create policy care_instructions_write on public.care_instructions
  for all
  using (
    (org_id = public.current_org() and public.has_permission(auth.uid(), 'instructions.manage'))
    or public.current_role_name() = 'super_admin'
  )
  with check (
    (org_id = public.current_org() and public.has_permission(auth.uid(), 'instructions.manage'))
    or public.current_role_name() = 'super_admin'
  );

-- Workers see their own acknowledgements; managers see the whole org's.
create policy care_instruction_acks_select on public.care_instruction_acknowledgements
  for select
  using (
    profile_id = auth.uid()
    or (org_id = public.current_org() and public.has_permission(auth.uid(), 'instructions.manage'))
    or public.current_role_name() = 'super_admin'
  );

-- A worker can only acknowledge as themselves, for a published instruction on
-- a participant they are allocated to (the subquery runs through
-- care_instructions' own select policy, which already enforces both).
create policy care_instruction_acks_insert on public.care_instruction_acknowledgements
  for insert
  with check (
    profile_id = auth.uid()
    and org_id = public.current_org()
    and exists (
      select 1 from public.care_instructions ci
      where ci.id = care_instruction_acknowledgements.instruction_id
        and ci.status = 'published'
        and ci.version = care_instruction_acknowledgements.version
    )
  );
