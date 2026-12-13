-- ShiftSync: tenant-isolation hardening (P0 findings from the multi-tenant
-- readiness review, docs/multi-tenant-readiness-review.md).
--
--  1. Invites are authorised by a server-written `invitations` table, never by
--     sign-up metadata (which any browser can set).
--  2. profiles: role / org_id / email can no longer be changed by the user.
--  3. organisations: status, approval, plan and trial fields can no longer be
--     changed by a tenant admin.
--  4. super_admin no longer bypasses tenant RLS (it behaves as `admin` inside
--     its own organisation). Platform-wide work must use the service role.
--  5. Portal participants can no longer read org-wide staff, intake and
--     rostering data.
--
-- Apply this BEFORE onboarding any other organisation.

-- ---------------------------------------------------------------------------
-- 1. Invitations
-- ---------------------------------------------------------------------------

create table public.invitations (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.organisations (id) on delete cascade,
  email text not null,
  role public.user_role not null,
  invited_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  expires_at timestamptz not null default (now() + interval '14 days'),
  used_at timestamptz,
  constraint invitations_role_not_super_admin check (role <> 'super_admin')
);

create index invitations_email_idx on public.invitations (lower(email));
create index invitations_org_id_idx on public.invitations (org_id);

alter table public.invitations enable row level security;

-- Written only by the service role (server-side inviteUser). Org admins can
-- see their own org's invitations; nobody can write through the API.
revoke insert, update, delete on public.invitations from anon, authenticated;

create policy invitations_select on public.invitations
  for select
  using (org_id = public.current_org() and public.has_permission(auth.uid(), 'users.manage'));

-- New-user provisioning. Authorisation comes ONLY from `invitations`, and only
-- when the auth row was created through the admin invite API (which sets
-- invited_at; a browser sign-up cannot). Everything in raw_user_meta_data
-- other than display fields is ignored.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = public
as $$
declare
  meta jsonb := coalesce(new.raw_user_meta_data, '{}'::jsonb);
  inv record;
  has_invite boolean := false;
  target_org_id uuid;
  target_role public.user_role;
begin
  if new.invited_at is not null then
    select * into inv
    from public.invitations
    where lower(email) = lower(new.email)
      and used_at is null
      and expires_at > now()
    order by created_at desc
    limit 1;
    has_invite := found;
  end if;

  if has_invite then
    target_org_id := inv.org_id;
    target_role := inv.role;
    update public.invitations set used_at = now() where id = inv.id;
  else
    insert into public.organisations (name, status)
    values (coalesce(nullif(trim(meta ->> 'org_name'), ''), 'New Organisation'), 'pending')
    returning id into target_org_id;
    target_role := 'admin';
  end if;

  insert into public.profiles (id, org_id, role, email, full_name)
  values (new.id, target_org_id, target_role, new.email, meta ->> 'full_name');

  return new;
end;
$$;

-- ---------------------------------------------------------------------------
-- 2. profiles: users may edit only their display name
-- ---------------------------------------------------------------------------

revoke update on public.profiles from anon, authenticated;
grant update (full_name) on public.profiles to authenticated;

drop policy profiles_update_self on public.profiles;
create policy profiles_update_self on public.profiles
  for update
  using (id = auth.uid())
  with check (id = auth.uid());

-- Belt and braces: even if a future migration re-grants table-level UPDATE,
-- API callers still cannot touch identity/authorisation columns.
create or replace function public.guard_profile_columns()
returns trigger
language plpgsql
as $$
begin
  if current_user in ('anon', 'authenticated') then
    if new.id is distinct from old.id
       or new.org_id is distinct from old.org_id
       or new.role is distinct from old.role
       or new.email is distinct from old.email then
      raise exception 'role, org_id and email cannot be changed directly'
        using errcode = '42501';
    end if;
  end if;
  return new;
end;
$$;

create trigger profiles_guard_columns
  before update on public.profiles
  for each row execute function public.guard_profile_columns();

-- ---------------------------------------------------------------------------
-- 3. organisations: tenant admins edit details, not status/plan/approval
-- ---------------------------------------------------------------------------

revoke update on public.organisations from anon, authenticated;
grant update (
  name, abn, ndis_registration_number, contact_name, contact_email,
  contact_phone, address, state, website, logo_url, logo_position,
  staff_count_estimate, participant_count_estimate,
  shift_sms_automation_enabled, shift_sms_lead_time_hours,
  shift_sms_confirmation_template, shift_sms_reminder_template
) on public.organisations to authenticated;

drop policy organisations_update on public.organisations;
create policy organisations_update on public.organisations
  for update
  using (id = public.current_org() and public.has_permission(auth.uid(), 'organisations.manage'))
  with check (id = public.current_org() and public.has_permission(auth.uid(), 'organisations.manage'));

create or replace function public.guard_organisation_columns()
returns trigger
language plpgsql
as $$
begin
  if current_user in ('anon', 'authenticated') then
    if new.id is distinct from old.id
       or new.status is distinct from old.status
       or new.approved_by is distinct from old.approved_by
       or new.approved_date is distinct from old.approved_date
       or new.rejection_reason is distinct from old.rejection_reason
       or new.notes is distinct from old.notes
       or new.subscription_plan is distinct from old.subscription_plan
       or new.trial_end_date is distinct from old.trial_end_date then
      raise exception 'organisation status, approval and plan fields are managed by the platform'
        using errcode = '42501';
    end if;
  end if;
  return new;
end;
$$;

create trigger organisations_guard_columns
  before update on public.organisations
  for each row execute function public.guard_organisation_columns();

-- ---------------------------------------------------------------------------
-- 4. super_admin is no longer a cross-tenant role
--
-- Every tenant policy has `or current_role_name() = 'super_admin'` as its
-- cross-tenant escape hatch. Rather than rewriting ~60 policies, the helper
-- now reports a super_admin as `admin`: they keep full admin rights inside
-- their own organisation (org_id = current_org() still applies) and lose
-- access to every other organisation's rows. The app's own route gating
-- still reads profiles.role directly, so the (platform) pages keep working
-- once built; platform-wide reads/writes must go through the service role
-- with an explicit, audited server action. The dead branches can be removed
-- when a platform_admins table replaces the enum value.
-- ---------------------------------------------------------------------------

create or replace function public.current_role_name()
returns text
language sql stable
security definer
set search_path = public
as $$
  select case when role = 'super_admin' then 'admin' else role::text end
  from public.profiles where id = auth.uid()
$$;

-- ---------------------------------------------------------------------------
-- 5. Participants (portal users) must not read org-wide staff/client data.
-- Same pattern documents_select already uses: org match AND a staff-side role.
-- ---------------------------------------------------------------------------

drop policy profiles_select on public.profiles;
create policy profiles_select on public.profiles
  for select
  using (
    id = auth.uid()
    or (org_id = public.current_org() and public.current_role_name() in ('admin', 'coordinator', 'staff'))
  );

drop policy client_intakes_select on public.client_intakes;
create policy client_intakes_select on public.client_intakes
  for select
  using (org_id = public.current_org() and public.current_role_name() in ('admin', 'coordinator', 'staff'));

drop policy client_intake_emergency_contacts_select on public.client_intake_emergency_contacts;
create policy client_intake_emergency_contacts_select on public.client_intake_emergency_contacts
  for select
  using (
    public.current_role_name() in ('admin', 'coordinator', 'staff')
    and exists (
      select 1 from public.client_intakes ci
      where ci.id = client_intake_emergency_contacts.client_intake_id
        and ci.org_id = public.current_org()
    )
  );

drop policy client_intake_matched_workers_select on public.client_intake_matched_workers;
create policy client_intake_matched_workers_select on public.client_intake_matched_workers
  for select
  using (
    public.current_role_name() in ('admin', 'coordinator', 'staff')
    and exists (
      select 1 from public.client_intakes ci
      where ci.id = client_intake_matched_workers.client_intake_id
        and ci.org_id = public.current_org()
    )
  );

drop policy support_workers_select on public.support_workers;
create policy support_workers_select on public.support_workers
  for select
  using (org_id = public.current_org() and public.current_role_name() in ('admin', 'coordinator', 'staff'));

drop policy support_worker_training_select on public.support_worker_training;
create policy support_worker_training_select on public.support_worker_training
  for select
  using (
    public.current_role_name() in ('admin', 'coordinator', 'staff')
    and exists (
      select 1 from public.support_workers sw
      where sw.id = support_worker_training.support_worker_id
        and sw.org_id = public.current_org()
    )
  );

drop policy staff_availability_select on public.staff_availability;
create policy staff_availability_select on public.staff_availability
  for select
  using (org_id = public.current_org() and public.current_role_name() in ('admin', 'coordinator', 'staff'));

drop policy shift_swap_requests_select on public.shift_swap_requests;
create policy shift_swap_requests_select on public.shift_swap_requests
  for select
  using (org_id = public.current_org() and public.current_role_name() in ('admin', 'coordinator', 'staff'));

drop policy shift_cover_requests_select on public.shift_cover_requests;
create policy shift_cover_requests_select on public.shift_cover_requests
  for select
  using (org_id = public.current_org() and public.current_role_name() in ('admin', 'coordinator', 'staff'));

drop policy billing_rates_select on public.billing_rates;
create policy billing_rates_select on public.billing_rates
  for select
  using (org_id = public.current_org() and public.current_role_name() in ('admin', 'coordinator', 'staff'));
