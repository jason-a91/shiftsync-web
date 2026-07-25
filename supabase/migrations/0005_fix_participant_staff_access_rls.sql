-- Fixes a real bug found during first live-database testing: participants
-- and participant_staff_access each had an RLS policy that queried the
-- other table, causing Postgres error 42P17 "infinite recursion detected
-- in policy for relation participants" on any participants query.
--
-- Fix: denormalize org_id directly onto participant_staff_access (populated
-- by a trigger from the referenced participant, since no app code writes to
-- this table yet — see the People module's deferred "Permissions" tab) so
-- its SELECT policy can check org membership without querying participants
-- at all, breaking the cycle. The original participant_staff_access_write
-- policy was declared `for all`, which also governs SELECT and still
-- queried participants — PERMISSIVE policies for the same command are OR'd
-- together, so that alone kept the cycle alive even after fixing the
-- dedicated SELECT policy. It's split into insert/update/delete policies
-- below so nothing participant_staff_access-related touches SELECT except
-- the one policy designed for it.

alter table public.participant_staff_access add column org_id uuid references public.organisations (id);

update public.participant_staff_access psa
set org_id = p.org_id
from public.participants p
where p.id = psa.participant_id and psa.org_id is null;

alter table public.participant_staff_access alter column org_id set not null;

create or replace function public.set_participant_staff_access_org_id()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  select org_id into new.org_id from public.participants where id = new.participant_id;
  return new;
end;
$$;

create trigger participant_staff_access_set_org_id
  before insert on public.participant_staff_access
  for each row execute function public.set_participant_staff_access_org_id();

drop policy participant_staff_access_select on public.participant_staff_access;
drop policy participant_staff_access_write on public.participant_staff_access;

create policy participant_staff_access_select on public.participant_staff_access
  for select
  using (
    profile_id = auth.uid()
    or (org_id = public.current_org() and public.current_role_name() in ('admin', 'coordinator'))
    or public.current_role_name() = 'super_admin'
  );

create policy participant_staff_access_insert on public.participant_staff_access
  for insert
  with check (
    exists (
      select 1 from public.participants p
      where p.id = participant_staff_access.participant_id
        and (
          (p.org_id = public.current_org() and public.has_permission(auth.uid(), 'participants.manage'))
          or public.current_role_name() = 'super_admin'
        )
    )
  );

create policy participant_staff_access_update on public.participant_staff_access
  for update
  using (
    exists (
      select 1 from public.participants p
      where p.id = participant_staff_access.participant_id
        and (
          (p.org_id = public.current_org() and public.has_permission(auth.uid(), 'participants.manage'))
          or public.current_role_name() = 'super_admin'
        )
    )
  );

create policy participant_staff_access_delete on public.participant_staff_access
  for delete
  using (
    exists (
      select 1 from public.participants p
      where p.id = participant_staff_access.participant_id
        and (
          (p.org_id = public.current_org() and public.has_permission(auth.uid(), 'participants.manage'))
          or public.current_role_name() = 'super_admin'
        )
    )
  );
