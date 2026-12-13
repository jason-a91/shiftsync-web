-- Cross-tenant isolation tests. Run against a LOCAL or STAGING database after
-- all migrations (never production: it creates and rolls back test rows).
--
--   psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -f supabase/tests/tenant_isolation.sql
--
-- Everything runs inside one transaction that is rolled back at the end. It
-- impersonates users the way PostgREST does (role `authenticated` + a JWT
-- `sub` claim), so RLS, column grants and triggers are exercised for real.
-- Any failed check raises an exception and the script exits non-zero.
-- Add a check here for every new table or policy.

begin;

create temp table results (name text, passed boolean, detail text);

create function pg_temp.check(p_name text, p_ok boolean, p_detail text default '')
returns void language plpgsql as $$
begin
  insert into results values (p_name, coalesce(p_ok, false), p_detail);
  if not coalesce(p_ok, false) then
    raise warning 'FAIL: % %', p_name, p_detail;
  end if;
end $$;

-- Run one statement as a signed-in API user. Returns 'rows:N' or 'error:<msg>'.
create function pg_temp.exec_as(p_uid uuid, p_sql text)
returns text language plpgsql as $$
declare n bigint;
begin
  perform set_config('request.jwt.claims', json_build_object('sub', p_uid, 'role', 'authenticated')::text, true);
  perform set_config('request.jwt.claim.sub', p_uid::text, true);
  set local role authenticated;
  begin
    execute p_sql;
    get diagnostics n = row_count;
    reset role;
    return 'rows:' || n;
  exception when others then
    reset role;
    return 'error:' || sqlerrm;
  end;
end $$;

create function pg_temp.count_as(p_uid uuid, p_table text)
returns bigint language plpgsql as $$
declare n bigint;
begin
  perform set_config('request.jwt.claims', json_build_object('sub', p_uid, 'role', 'authenticated')::text, true);
  perform set_config('request.jwt.claim.sub', p_uid::text, true);
  set local role authenticated;
  execute format('select count(*) from %s', p_table) into n;
  reset role;
  return n;
end $$;

-- ---------------------------------------------------------------------------
-- Fixtures (created as the table owner, i.e. bypassing RLS)
-- ---------------------------------------------------------------------------

-- Self-serve sign-ups: each creates its own org + admin via handle_new_user.
insert into auth.users (id, email, raw_user_meta_data) values
  ('00000000-0000-0000-0000-0000000000a1', 'admin-a@test.local', '{"org_name":"Org A","full_name":"Admin A"}'),
  ('00000000-0000-0000-0000-0000000000b1', 'admin-b@test.local', '{"org_name":"Org B","full_name":"Admin B"}');

update public.organisations set status = 'approved';

create temp table fx as
select
  (select org_id from public.profiles where id = '00000000-0000-0000-0000-0000000000a1') as org_a,
  (select org_id from public.profiles where id = '00000000-0000-0000-0000-0000000000b1') as org_b;

-- Invited users in org A (staff + participant), via the invitation path.
insert into public.invitations (org_id, email, role)
select org_a, 'staff-a@test.local', 'staff'::public.user_role from fx
union all select org_a, 'part-a@test.local', 'participant'::public.user_role from fx;

insert into auth.users (id, email, invited_at) values
  ('00000000-0000-0000-0000-0000000000a2', 'staff-a@test.local', now()),
  ('00000000-0000-0000-0000-0000000000a3', 'part-a@test.local', now());

-- Org A data.
insert into public.support_workers (org_id, profile_id, name, ndis_worker_screening)
select org_a, '00000000-0000-0000-0000-0000000000a2', 'Staff A', 'SCR-A' from fx;
insert into public.client_intakes (org_id, name) select org_a, 'Prospect A' from fx;
insert into public.client_intake_emergency_contacts (client_intake_id, name)
select id, 'Emergency A' from public.client_intakes;
insert into public.billing_rates (org_id, ndis_service_code, ndis_service_name, hourly_rate)
select org_a, '01_011', 'Rate A', 60 from fx;
insert into public.participants (org_id, name, ndis_number) select org_a, 'Participant A', '111' from fx;

-- Org B data.
insert into public.participants (org_id, name, ndis_number) select org_b, 'Participant B', '222' from fx;
insert into public.billing_rates (org_id, ndis_service_code, ndis_service_name, hourly_rate)
select org_b, '01_011', 'Rate B', 70 from fx;
insert into public.client_intakes (org_id, name) select org_b, 'Prospect B' from fx;

-- ---------------------------------------------------------------------------
-- 1. Sign-up / invitation hijack
-- ---------------------------------------------------------------------------

insert into auth.users (id, email, raw_user_meta_data) values
  ('00000000-0000-0000-0000-0000000000e1', 'evil@test.local',
   (select json_build_object('invited_org_id', org_a, 'invited_role', 'super_admin', 'org_name', 'Evil')::jsonb from fx));

select pg_temp.check('signup metadata cannot join another org',
  (select org_id from public.profiles where id = '00000000-0000-0000-0000-0000000000e1') is distinct from (select org_a from fx));
select pg_temp.check('signup metadata cannot grant super_admin',
  (select role from public.profiles where id = '00000000-0000-0000-0000-0000000000e1') = 'admin');
select pg_temp.check('self-serve signup lands in a pending org',
  (select o.status from public.profiles p join public.organisations o on o.id = p.org_id
    where p.id = '00000000-0000-0000-0000-0000000000e1') = 'pending');

-- An invitation is not honoured for a browser sign-up (no invited_at).
insert into public.invitations (org_id, email, role) select org_a, 'sniper@test.local', 'admin' from fx;
insert into auth.users (id, email) values ('00000000-0000-0000-0000-0000000000e2', 'sniper@test.local');
select pg_temp.check('invitation ignored when user was not created via admin invite',
  (select org_id from public.profiles where id = '00000000-0000-0000-0000-0000000000e2') is distinct from (select org_a from fx));

select pg_temp.check('admin-invited staff joins inviting org with invited role',
  (select org_id from public.profiles where id = '00000000-0000-0000-0000-0000000000a2') = (select org_a from fx)
  and (select role from public.profiles where id = '00000000-0000-0000-0000-0000000000a2') = 'staff');
select pg_temp.check('invitation is marked used',
  (select used_at is not null from public.invitations where email = 'staff-a@test.local'));

do $$
begin
  begin
    insert into public.invitations (org_id, email, role)
    select org_a, 'x@test.local', 'super_admin' from fx;
    perform pg_temp.check('super_admin invitation rejected', false);
  exception when check_violation then
    perform pg_temp.check('super_admin invitation rejected', true);
  end;
end $$;

select pg_temp.check('API users cannot write invitations',
  pg_temp.exec_as('00000000-0000-0000-0000-0000000000a1',
    format($q$insert into public.invitations (org_id, email, role) values (%L, 'z@test.local', 'staff')$q$, (select org_a from fx)))
  like 'error:%');
select pg_temp.check('other org cannot read invitations',
  pg_temp.count_as('00000000-0000-0000-0000-0000000000b1', 'public.invitations') = 0);

-- ---------------------------------------------------------------------------
-- 2. profiles self-escalation
-- ---------------------------------------------------------------------------

select pg_temp.check('user cannot set own role',
  pg_temp.exec_as('00000000-0000-0000-0000-0000000000a2',
    $q$update public.profiles set role = 'super_admin' where id = '00000000-0000-0000-0000-0000000000a2'$q$) like 'error:%');
select pg_temp.check('user cannot move themselves to another org',
  pg_temp.exec_as('00000000-0000-0000-0000-0000000000b1',
    format($q$update public.profiles set org_id = %L where id = '00000000-0000-0000-0000-0000000000b1'$q$, (select org_a from fx))) like 'error:%');
select pg_temp.check('user cannot change own email',
  pg_temp.exec_as('00000000-0000-0000-0000-0000000000a2',
    $q$update public.profiles set email = 'x@y.z' where id = '00000000-0000-0000-0000-0000000000a2'$q$) like 'error:%');
select pg_temp.check('user can still edit own display name',
  pg_temp.exec_as('00000000-0000-0000-0000-0000000000a2',
    $q$update public.profiles set full_name = 'Renamed' where id = '00000000-0000-0000-0000-0000000000a2'$q$) = 'rows:1');
select pg_temp.check('user cannot edit someone else''s profile',
  pg_temp.exec_as('00000000-0000-0000-0000-0000000000a1',
    $q$update public.profiles set full_name = 'Hacked' where id = '00000000-0000-0000-0000-0000000000a2'$q$) = 'rows:0');

-- ---------------------------------------------------------------------------
-- 3. organisation self-approval / plan changes
-- ---------------------------------------------------------------------------

select pg_temp.check('org admin cannot change org status',
  pg_temp.exec_as('00000000-0000-0000-0000-0000000000a1', $q$update public.organisations set status = 'pending'$q$) like 'error:%');
select pg_temp.check('org admin cannot change subscription plan',
  pg_temp.exec_as('00000000-0000-0000-0000-0000000000a1', $q$update public.organisations set subscription_plan = 'enterprise'$q$) like 'error:%');
select pg_temp.check('org admin cannot extend trial',
  pg_temp.exec_as('00000000-0000-0000-0000-0000000000a1', $q$update public.organisations set trial_end_date = '2099-01-01'$q$) like 'error:%');
select pg_temp.check('org admin can edit org details',
  pg_temp.exec_as('00000000-0000-0000-0000-0000000000a1',
    format($q$update public.organisations set name = 'Org A Renamed' where id = %L$q$, (select org_a from fx))) = 'rows:1');
select pg_temp.check('org admin cannot edit another org',
  pg_temp.exec_as('00000000-0000-0000-0000-0000000000a1',
    format($q$update public.organisations set name = 'Pwned' where id = %L$q$, (select org_b from fx))) = 'rows:0');
select pg_temp.check('staff cannot edit org details',
  pg_temp.exec_as('00000000-0000-0000-0000-0000000000a2',
    format($q$update public.organisations set name = 'Nope' where id = %L$q$, (select org_a from fx))) = 'rows:0');

-- ---------------------------------------------------------------------------
-- 4. super_admin is not cross-tenant
-- ---------------------------------------------------------------------------

update public.profiles set role = 'super_admin' where id = '00000000-0000-0000-0000-0000000000a1';

select pg_temp.check('super_admin sees only its own org row',
  pg_temp.count_as('00000000-0000-0000-0000-0000000000a1', 'public.organisations') = 1);
select pg_temp.check('super_admin cannot read other org participants',
  pg_temp.count_as('00000000-0000-0000-0000-0000000000a1', 'public.participants') = 1);
select pg_temp.check('super_admin cannot read other org intakes',
  pg_temp.count_as('00000000-0000-0000-0000-0000000000a1', 'public.client_intakes') = 1);
select pg_temp.check('super_admin cannot read other org profiles',
  pg_temp.count_as('00000000-0000-0000-0000-0000000000a1', 'public.profiles') = 3);
select pg_temp.check('super_admin keeps admin rights in own org',
  pg_temp.exec_as('00000000-0000-0000-0000-0000000000a1', $q$update public.participants set notes = 'ok'$q$) = 'rows:1');

update public.profiles set role = 'admin' where id = '00000000-0000-0000-0000-0000000000a1';

-- ---------------------------------------------------------------------------
-- 5. Plain cross-org isolation (admin of A vs data of B)
-- ---------------------------------------------------------------------------

select pg_temp.check('A admin sees only A participants',
  pg_temp.count_as('00000000-0000-0000-0000-0000000000a1', 'public.participants') = 1);
select pg_temp.check('A admin sees only A billing rates',
  pg_temp.count_as('00000000-0000-0000-0000-0000000000a1', 'public.billing_rates') = 1);
select pg_temp.check('A admin cannot insert into org B',
  pg_temp.exec_as('00000000-0000-0000-0000-0000000000a1',
    format($q$insert into public.participants (org_id, name, ndis_number) values (%L, 'x', '9')$q$, (select org_b from fx))) like 'error:%');
select pg_temp.check('A admin cannot move a row into org B',
  pg_temp.exec_as('00000000-0000-0000-0000-0000000000a1',
    format($q$update public.participants set org_id = %L$q$, (select org_b from fx))) like 'error:%');
select pg_temp.check('A admin cannot update B rows',
  pg_temp.exec_as('00000000-0000-0000-0000-0000000000a1',
    format($q$update public.billing_rates set hourly_rate = 1 where org_id = %L$q$, (select org_b from fx))) = 'rows:0');
select pg_temp.check('A admin cannot delete B rows',
  pg_temp.exec_as('00000000-0000-0000-0000-0000000000a1',
    format($q$delete from public.client_intakes where org_id = %L$q$, (select org_b from fx))) = 'rows:0');
select pg_temp.check('A admin sees only own-org profiles',
  pg_temp.count_as('00000000-0000-0000-0000-0000000000a1', 'public.profiles') = 3);

-- ---------------------------------------------------------------------------
-- 6. Participant (portal) role sees no org-wide staff/client data
-- ---------------------------------------------------------------------------

select pg_temp.check('participant sees only own profile',
  pg_temp.count_as('00000000-0000-0000-0000-0000000000a3', 'public.profiles') = 1);
select pg_temp.check('participant cannot read client intakes',
  pg_temp.count_as('00000000-0000-0000-0000-0000000000a3', 'public.client_intakes') = 0);
select pg_temp.check('participant cannot read intake emergency contacts',
  pg_temp.count_as('00000000-0000-0000-0000-0000000000a3', 'public.client_intake_emergency_contacts') = 0);
select pg_temp.check('participant cannot read the staff directory',
  pg_temp.count_as('00000000-0000-0000-0000-0000000000a3', 'public.support_workers') = 0);
select pg_temp.check('participant cannot read billing rates',
  pg_temp.count_as('00000000-0000-0000-0000-0000000000a3', 'public.billing_rates') = 0);
select pg_temp.check('participant cannot read staff availability',
  pg_temp.count_as('00000000-0000-0000-0000-0000000000a3', 'public.staff_availability') = 0);
select pg_temp.check('participant cannot read swap/cover requests',
  pg_temp.count_as('00000000-0000-0000-0000-0000000000a3', 'public.shift_swap_requests') = 0
  and pg_temp.count_as('00000000-0000-0000-0000-0000000000a3', 'public.shift_cover_requests') = 0);
select pg_temp.check('participant cannot read other participants',
  pg_temp.count_as('00000000-0000-0000-0000-0000000000a3', 'public.participants') = 0);
select pg_temp.check('participant cannot read documents',
  pg_temp.count_as('00000000-0000-0000-0000-0000000000a3', 'public.documents') = 0);

-- Staff keep the access they need (guards against over-restriction).
select pg_temp.check('staff can read intakes of own org',
  pg_temp.count_as('00000000-0000-0000-0000-0000000000a2', 'public.client_intakes') = 1);
select pg_temp.check('staff can read the staff directory',
  pg_temp.count_as('00000000-0000-0000-0000-0000000000a2', 'public.support_workers') = 1);
select pg_temp.check('staff can read billing rates of own org',
  pg_temp.count_as('00000000-0000-0000-0000-0000000000a2', 'public.billing_rates') = 1);
select pg_temp.check('staff can read own-org profiles',
  pg_temp.count_as('00000000-0000-0000-0000-0000000000a2', 'public.profiles') = 3);

-- ---------------------------------------------------------------------------
-- Report
-- ---------------------------------------------------------------------------

select name, passed, detail from results order by passed, name;

do $$
declare failed int;
begin
  select count(*) into failed from results where not passed;
  if failed > 0 then
    raise exception '% tenant isolation check(s) FAILED', failed;
  end if;
  raise notice 'All % tenant isolation checks passed', (select count(*) from results);
end $$;

rollback;
