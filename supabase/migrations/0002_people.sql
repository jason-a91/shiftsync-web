-- ShiftSync Phase 1: People module — organisations detail fields, participants,
-- support workers, client intake, staff onboarding.
--
-- Scope calls made translating from the Base44 entities (documented inline,
-- not silently cut): PendingOrgAssignment is dropped in favor of Supabase's
-- native `auth.admin.inviteUserByEmail` (it passes `invited_org_id`/
-- `invited_role` through user metadata, which the Phase 0 `handle_new_user`
-- trigger already knows how to consume). ClientIntake's `suitability_assessment`,
-- `risk_screening`, and the `intake_continuity_plan` object stay as jsonb
-- rather than being flattened to columns — they're small, fixed-shape,
-- per-record objects with no cross-record query/reporting need yet.

-- ---------------------------------------------------------------------------
-- New enums
-- ---------------------------------------------------------------------------

alter type public.org_status add value if not exists 'suspended';

create type public.au_state as enum ('NSW', 'VIC', 'QLD', 'WA', 'SA', 'TAS', 'ACT', 'NT');
create type public.staff_count_estimate as enum ('1-5', '6-20', '21-50', '51-100', '100+');
create type public.participant_count_estimate as enum ('1-10', '11-30', '31-60', '61-100', '100+');
create type public.subscription_plan as enum ('trial', 'basic', 'professional', 'enterprise');

create type public.worker_status as enum ('available', 'busy', 'on_leave', 'unavailable');

create type public.intake_status as enum ('enquiry', 'assessment', 'approved', 'onboarding', 'active');
create type public.funding_type as enum ('agency_managed', 'plan_managed', 'self_managed');

create type public.employment_type as enum ('full_time', 'part_time', 'casual', 'contractor');
create type public.onboarding_status as enum (
  'not_started', 'in_progress', 'awaiting_documents', 'screening_pending',
  'training_pending', 'ready_for_review', 'approved', 'blocked'
);
create type public.onboarding_doc_type as enum (
  'ndis_worker_screening', 'police_check', 'wwc_check', 'right_to_work',
  'driver_licence', 'employment_contract', 'code_of_conduct', 'privacy_agreement',
  'conflict_of_interest', 'medication_competency', 'first_aid', 'qualifications', 'other'
);
create type public.onboarding_doc_status as enum (
  'pending', 'uploaded', 'sent', 'signed', 'complete', 'not_required', 'expired'
);
create type public.training_assignment_status as enum ('not_started', 'in_progress', 'completed', 'required');

-- ---------------------------------------------------------------------------
-- Organisation detail fields (table already created in 0001)
-- ---------------------------------------------------------------------------

alter table public.organisations
  add column abn text,
  add column ndis_registration_number text,
  add column contact_name text,
  add column contact_email text,
  add column contact_phone text,
  add column address text,
  add column state public.au_state,
  add column website text,
  add column logo_url text,
  add column logo_position text,
  add column staff_count_estimate public.staff_count_estimate,
  add column participant_count_estimate public.participant_count_estimate,
  add column approved_by uuid references public.profiles (id),
  add column approved_date date,
  add column rejection_reason text,
  add column notes text,
  add column subscription_plan public.subscription_plan not null default 'trial',
  add column trial_end_date date,
  add column shift_sms_automation_enabled boolean not null default true,
  add column shift_sms_lead_time_hours integer not null default 24,
  add column shift_sms_confirmation_template text,
  add column shift_sms_reminder_template text;

-- ---------------------------------------------------------------------------
-- Participants
-- ---------------------------------------------------------------------------

create table public.participants (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.organisations (id),
  profile_id uuid references public.profiles (id),
  name text not null,
  ndis_number text not null,
  date_of_birth date,
  address text,
  phone text,
  email text,
  emergency_contact_name text,
  emergency_contact_phone text,
  emergency_contact_relationship text,
  plan_start_date date,
  plan_end_date date,
  plan_budget numeric,
  support_goals text,
  risk_assessment text,
  primary_diagnosis text,
  secondary_diagnosis text,
  mobility text,
  medical_information text,
  medication_details text,
  communication_preferences text,
  cultural_considerations text,
  photo_url text,
  consent_obtained boolean not null default false,
  is_active boolean not null default true,
  ndis_services text[] not null default '{}',
  notes text,
  slack_channel text,
  slack_channel_id text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  created_by uuid references public.profiles (id)
);

create index participants_org_id_idx on public.participants (org_id);

create trigger participants_set_updated_at
  before update on public.participants
  for each row execute function public.set_updated_at();

-- Replaces Participant.allowed_staff_emails with a real join table.
create table public.participant_staff_access (
  participant_id uuid not null references public.participants (id) on delete cascade,
  profile_id uuid not null references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (participant_id, profile_id)
);

-- ---------------------------------------------------------------------------
-- Support workers (staff)
-- ---------------------------------------------------------------------------

create table public.support_workers (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.organisations (id),
  profile_id uuid not null unique references public.profiles (id),
  name text not null,
  employee_id text,
  phone text,
  address text,
  employment_start_date date,
  role_title text,
  department text,
  status public.worker_status not null default 'available',
  qualifications text[] not null default '{}',
  ndis_worker_screening text not null,
  screening_expiry date,
  first_aid_expiry date,
  induction_completed boolean not null default false,
  photo_url text,
  emergency_contact text,
  notes text,
  wwc_number text,
  wwc_expiry date,
  cpr_verified boolean not null default false,
  cpr_expiry date,
  first_aid_verified boolean not null default false,
  induction_date date,
  base_pay_rate numeric,
  pay_level text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  created_by uuid references public.profiles (id)
);

create index support_workers_org_id_idx on public.support_workers (org_id);

create trigger support_workers_set_updated_at
  before update on public.support_workers
  for each row execute function public.set_updated_at();

create table public.support_worker_training (
  id uuid primary key default gen_random_uuid(),
  support_worker_id uuid not null references public.support_workers (id) on delete cascade,
  name text not null,
  issuer text,
  date_completed date,
  expiry_date date,
  created_at timestamptz not null default now()
);

create index support_worker_training_worker_id_idx on public.support_worker_training (support_worker_id);

-- ---------------------------------------------------------------------------
-- Client intake
-- ---------------------------------------------------------------------------

create table public.client_intakes (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.organisations (id),
  status public.intake_status not null default 'enquiry',
  name text not null,
  preferred_name text,
  date_of_birth date,
  gender text,
  pronouns text,
  address text,
  phone text,
  email text,
  ndis_number text,
  plan_start_date date,
  plan_end_date date,
  plan_budget numeric,
  funding_type public.funding_type,
  primary_language text,
  interpreter_required text,
  cultural_background text,
  atsi text,
  religion text,
  primary_contact_name text,
  primary_contact_relationship text,
  primary_contact_phone text,
  decision_making_type text,
  guardian_name text,
  guardian_order text,
  guardian_contact text,
  support_goals text,
  required_services text[] not null default '{}',
  primary_diagnosis text,
  secondary_diagnosis text,
  medical_information text,
  medication_details text,
  known_allergies text,
  gp_name text,
  specialists text,
  health_fund text,
  communication_method text,
  plan_manager text,
  support_coordinator text,
  ndis_support_categories text,
  other_providers text,
  preferred_days_times text,
  support_locations text,
  referral_source text,
  consent_info_signed boolean,
  service_agreement_signed boolean,
  privacy_agreement_signed boolean,
  photo_consent boolean,
  consent_share_info boolean,
  intake_staff_name text,
  intake_staff_position text,
  intake_date date,
  assigned_to_profile_id uuid references public.profiles (id),
  notes text,
  enquiry_date date,
  suitability_assessment jsonb,
  risk_screening jsonb,
  consent_complete boolean not null default false,
  service_agreement_complete boolean not null default false,
  risks_screened boolean not null default false,
  support_plan_uploaded boolean not null default false,
  worker_matched boolean not null default false,
  continuity_plan_created boolean not null default false,
  service_agreement_url text,
  service_agreement_filename text,
  service_agreement_uploaded_date timestamptz,
  intake_form_url text,
  intake_form_filename text,
  intake_form_uploaded_date timestamptz,
  support_plan_url text,
  support_plan_filename text,
  support_plan_uploaded_date timestamptz,
  continuity_plan jsonb,
  participant_id uuid references public.participants (id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  created_by uuid references public.profiles (id)
);

create index client_intakes_org_id_idx on public.client_intakes (org_id);

create trigger client_intakes_set_updated_at
  before update on public.client_intakes
  for each row execute function public.set_updated_at();

create table public.client_intake_emergency_contacts (
  id uuid primary key default gen_random_uuid(),
  client_intake_id uuid not null references public.client_intakes (id) on delete cascade,
  name text not null,
  relationship text,
  phone_day text,
  phone_after_hours text,
  authorised_decisions text,
  created_at timestamptz not null default now()
);

create index client_intake_emergency_contacts_intake_id_idx
  on public.client_intake_emergency_contacts (client_intake_id);

create table public.client_intake_matched_workers (
  client_intake_id uuid not null references public.client_intakes (id) on delete cascade,
  support_worker_id uuid not null references public.support_workers (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (client_intake_id, support_worker_id)
);

-- ---------------------------------------------------------------------------
-- Staff onboarding
-- ---------------------------------------------------------------------------

create table public.staff_onboardings (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.organisations (id),
  support_worker_id uuid not null unique references public.support_workers (id) on delete cascade,
  role_title text,
  employment_type public.employment_type,
  start_date date,
  region text,
  supervisor_profile_id uuid references public.profiles (id),
  onboarding_status public.onboarding_status not null default 'not_started',
  roster_blocked boolean not null default true,
  roster_approved boolean not null default false,
  roster_approved_by uuid references public.profiles (id),
  roster_approved_date timestamptz,
  supervisor_approval_notes text,
  readiness_score numeric not null default 0,
  current_step integer not null default 1,
  profile_completed boolean not null default false,
  employment_details_completed boolean not null default false,
  screening_completed boolean not null default false,
  documents_completed boolean not null default false,
  declarations_completed boolean not null default false,
  training_completed boolean not null default false,
  competency_completed boolean not null default false,
  role_requires_medication boolean not null default false,
  role_requires_transport boolean not null default false,
  role_requires_bsp boolean not null default false,
  onboarding_completed boolean not null default false,
  completion_date timestamptz,
  reminder_sent_date timestamptz,
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  created_by uuid references public.profiles (id)
);

create index staff_onboardings_org_id_idx on public.staff_onboardings (org_id);

create trigger staff_onboardings_set_updated_at
  before update on public.staff_onboardings
  for each row execute function public.set_updated_at();

create table public.onboarding_required_documents (
  id uuid primary key default gen_random_uuid(),
  staff_onboarding_id uuid not null references public.staff_onboardings (id) on delete cascade,
  name text not null,
  type public.onboarding_doc_type not null default 'other',
  status public.onboarding_doc_status not null default 'pending',
  required boolean not null default true,
  file_url text,
  expiry_date date,
  uploaded_date timestamptz,
  created_at timestamptz not null default now()
);

create index onboarding_required_documents_onboarding_id_idx
  on public.onboarding_required_documents (staff_onboarding_id);

create table public.onboarding_training_modules (
  id uuid primary key default gen_random_uuid(),
  staff_onboarding_id uuid not null references public.staff_onboardings (id) on delete cascade,
  module_name text not null,
  is_mandatory boolean not null default true,
  assigned_date timestamptz,
  status public.training_assignment_status not null default 'not_started',
  completed_date timestamptz,
  created_at timestamptz not null default now()
);

create index onboarding_training_modules_onboarding_id_idx
  on public.onboarding_training_modules (staff_onboarding_id);

-- ---------------------------------------------------------------------------
-- Permissions: extend role_permissions to match lib/rbac/policy.ts
-- ---------------------------------------------------------------------------

insert into public.role_permissions (role, permission) values
  ('super_admin', 'participants.manage'),
  ('super_admin', 'staff.manage'),
  ('super_admin', 'intakes.manage'),
  ('super_admin', 'onboarding.manage'),
  ('admin', 'participants.manage'),
  ('admin', 'staff.manage'),
  ('admin', 'intakes.manage'),
  ('admin', 'onboarding.manage'),
  ('coordinator', 'participants.manage'),
  ('coordinator', 'staff.manage'),
  ('coordinator', 'intakes.manage'),
  ('coordinator', 'onboarding.manage');

-- ---------------------------------------------------------------------------
-- Row Level Security
-- ---------------------------------------------------------------------------

alter table public.participants enable row level security;
alter table public.participant_staff_access enable row level security;
alter table public.support_workers enable row level security;
alter table public.support_worker_training enable row level security;
alter table public.client_intakes enable row level security;
alter table public.client_intake_emergency_contacts enable row level security;
alter table public.client_intake_matched_workers enable row level security;
alter table public.staff_onboardings enable row level security;
alter table public.onboarding_required_documents enable row level security;
alter table public.onboarding_training_modules enable row level security;

-- Participants: admin/coordinator see the whole org; staff only see
-- participants they've been explicitly granted access to (matches Base44's
-- allowed_staff_emails ACL). Phase 2 adds an OR branch for participants a
-- staff member has an upcoming/past shift with.
create policy participants_select on public.participants
  for select
  using (
    (
      org_id = public.current_org()
      and (
        public.current_role_name() in ('admin', 'coordinator')
        or exists (
          select 1 from public.participant_staff_access psa
          where psa.participant_id = participants.id and psa.profile_id = auth.uid()
        )
      )
    )
    or public.current_role_name() = 'super_admin'
  );

create policy participants_write on public.participants
  for all
  using (
    (org_id = public.current_org() and public.has_permission(auth.uid(), 'participants.manage'))
    or public.current_role_name() = 'super_admin'
  );

create policy participant_staff_access_select on public.participant_staff_access
  for select
  using (
    profile_id = auth.uid()
    or exists (
      select 1 from public.participants p
      where p.id = participant_staff_access.participant_id
        and (p.org_id = public.current_org() or public.current_role_name() = 'super_admin')
        and public.current_role_name() in ('admin', 'coordinator', 'super_admin')
    )
  );

create policy participant_staff_access_write on public.participant_staff_access
  for all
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

-- Support workers: visible to everyone in the org (staff directory), writes
-- restricted to admin/coordinator.
create policy support_workers_select on public.support_workers
  for select
  using (org_id = public.current_org() or public.current_role_name() = 'super_admin');

create policy support_workers_write on public.support_workers
  for all
  using (
    (org_id = public.current_org() and public.has_permission(auth.uid(), 'staff.manage'))
    or public.current_role_name() = 'super_admin'
  );

create policy support_worker_training_select on public.support_worker_training
  for select
  using (
    exists (
      select 1 from public.support_workers sw
      where sw.id = support_worker_training.support_worker_id
        and (sw.org_id = public.current_org() or public.current_role_name() = 'super_admin')
    )
  );

create policy support_worker_training_write on public.support_worker_training
  for all
  using (
    exists (
      select 1 from public.support_workers sw
      where sw.id = support_worker_training.support_worker_id
        and (
          (sw.org_id = public.current_org() and public.has_permission(auth.uid(), 'staff.manage'))
          or public.current_role_name() = 'super_admin'
        )
    )
  );

-- Client intake: admin/coordinator/staff can all view (matches the register
-- being a shared team workspace); writes restricted to admin/coordinator.
create policy client_intakes_select on public.client_intakes
  for select
  using (org_id = public.current_org() or public.current_role_name() = 'super_admin');

create policy client_intakes_write on public.client_intakes
  for all
  using (
    (org_id = public.current_org() and public.has_permission(auth.uid(), 'intakes.manage'))
    or public.current_role_name() = 'super_admin'
  );

create policy client_intake_emergency_contacts_select on public.client_intake_emergency_contacts
  for select
  using (
    exists (
      select 1 from public.client_intakes ci
      where ci.id = client_intake_emergency_contacts.client_intake_id
        and (ci.org_id = public.current_org() or public.current_role_name() = 'super_admin')
    )
  );

create policy client_intake_emergency_contacts_write on public.client_intake_emergency_contacts
  for all
  using (
    exists (
      select 1 from public.client_intakes ci
      where ci.id = client_intake_emergency_contacts.client_intake_id
        and (
          (ci.org_id = public.current_org() and public.has_permission(auth.uid(), 'intakes.manage'))
          or public.current_role_name() = 'super_admin'
        )
    )
  );

create policy client_intake_matched_workers_select on public.client_intake_matched_workers
  for select
  using (
    exists (
      select 1 from public.client_intakes ci
      where ci.id = client_intake_matched_workers.client_intake_id
        and (ci.org_id = public.current_org() or public.current_role_name() = 'super_admin')
    )
  );

create policy client_intake_matched_workers_write on public.client_intake_matched_workers
  for all
  using (
    exists (
      select 1 from public.client_intakes ci
      where ci.id = client_intake_matched_workers.client_intake_id
        and (
          (ci.org_id = public.current_org() and public.has_permission(auth.uid(), 'intakes.manage'))
          or public.current_role_name() = 'super_admin'
        )
    )
  );

-- Staff onboarding: admin/coordinator manage it; a worker can see their own
-- onboarding record (read-only) to track their own progress.
create policy staff_onboardings_select on public.staff_onboardings
  for select
  using (
    (
      org_id = public.current_org()
      and (
        public.current_role_name() in ('admin', 'coordinator')
        or exists (
          select 1 from public.support_workers sw
          where sw.id = staff_onboardings.support_worker_id and sw.profile_id = auth.uid()
        )
      )
    )
    or public.current_role_name() = 'super_admin'
  );

create policy staff_onboardings_write on public.staff_onboardings
  for all
  using (
    (org_id = public.current_org() and public.has_permission(auth.uid(), 'onboarding.manage'))
    or public.current_role_name() = 'super_admin'
  );

create policy onboarding_required_documents_select on public.onboarding_required_documents
  for select
  using (
    exists (
      select 1 from public.staff_onboardings so
      join public.support_workers sw on sw.id = so.support_worker_id
      where so.id = onboarding_required_documents.staff_onboarding_id
        and (
          so.org_id = public.current_org()
          and (public.current_role_name() in ('admin', 'coordinator') or sw.profile_id = auth.uid())
        )
        or public.current_role_name() = 'super_admin'
    )
  );

create policy onboarding_required_documents_write on public.onboarding_required_documents
  for all
  using (
    exists (
      select 1 from public.staff_onboardings so
      where so.id = onboarding_required_documents.staff_onboarding_id
        and (
          (so.org_id = public.current_org() and public.has_permission(auth.uid(), 'onboarding.manage'))
          or public.current_role_name() = 'super_admin'
        )
    )
  );

create policy onboarding_training_modules_select on public.onboarding_training_modules
  for select
  using (
    exists (
      select 1 from public.staff_onboardings so
      join public.support_workers sw on sw.id = so.support_worker_id
      where so.id = onboarding_training_modules.staff_onboarding_id
        and (
          so.org_id = public.current_org()
          and (public.current_role_name() in ('admin', 'coordinator') or sw.profile_id = auth.uid())
        )
        or public.current_role_name() = 'super_admin'
    )
  );

create policy onboarding_training_modules_write on public.onboarding_training_modules
  for all
  using (
    exists (
      select 1 from public.staff_onboardings so
      where so.id = onboarding_training_modules.staff_onboarding_id
        and (
          (so.org_id = public.current_org() and public.has_permission(auth.uid(), 'onboarding.manage'))
          or public.current_role_name() = 'super_admin'
        )
    )
  );
