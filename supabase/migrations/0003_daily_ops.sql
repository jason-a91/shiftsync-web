-- ShiftSync Phase 2: Daily ops — shifts/roster, shift notes, tasks, messages,
-- notifications.
--
-- Scope calls (documented, not silent): Base44's `AdminDutyRoster` and
-- `AdminDutyProfile` entities have no page built against them anywhere in
-- the current app (grepped the frontend, nothing reads/writes them) — not
-- ported. `ShiftNoteTracker.jsx` despite its name is an unrelated Xero
-- invoice-reconciliation tool running on localStorage/demo data, not a
-- shift-notes page — the real shift-notes model is `SupportSession`
-- (-> support_sessions here), ported in full.

-- ---------------------------------------------------------------------------
-- Enums
-- ---------------------------------------------------------------------------

create type public.recurrence_pattern as enum ('once', 'daily', 'weekly', 'fortnightly', 'monthly');
create type public.shift_status as enum (
  'draft', 'published', 'offered', 'accepted', 'confirmed', 'checked_in',
  'checked_out', 'notes_submitted', 'manager_reviewed', 'payroll_ready',
  'completed', 'cancelled'
);
create type public.sms_log_type as enum ('confirmation', 'reminder');
create type public.sms_recipient_source as enum ('participant', 'emergency_contact', 'none');
create type public.sms_log_status as enum ('sent', 'failed', 'skipped');

create type public.request_status as enum ('pending', 'accepted', 'declined', 'cancelled');
create type public.cover_request_type as enum ('cover', 'swap');

create type public.availability_entry_type as enum ('recurring', 'leave');
create type public.availability_status as enum ('available', 'unavailable', 'preferred');
create type public.leave_reason as enum ('annual_leave', 'sick_leave', 'personal', 'training', 'other');

create type public.session_status as enum ('scheduled', 'in_progress', 'completed', 'cancelled');
create type public.session_approval_status as enum (
  'pending_approval', 'approved', 'rejected', 'participant_confirmed', 'participant_disputed'
);
create type public.note_template as enum ('core', 'soap', 'recovery');
create type public.participant_mood as enum ('positive', 'neutral', 'negative', 'anxious', 'excited');

create type public.task_priority as enum ('low', 'medium', 'high', 'urgent');
create type public.task_status as enum ('pending', 'in_progress', 'completed', 'cancelled');

create type public.message_priority as enum ('normal', 'high', 'urgent');

create type public.notification_type as enum (
  'compliance_expiry', 'shift_assigned', 'incident_reminder', 'document_expiring', 'general'
);
create type public.notification_priority as enum ('low', 'medium', 'high', 'critical');
create type public.notification_method as enum ('email', 'push', 'both');

-- ---------------------------------------------------------------------------
-- Shifts
-- ---------------------------------------------------------------------------

create table public.shift_assignments (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.organisations (id),
  participant_id uuid not null references public.participants (id),
  support_worker_id uuid not null references public.support_workers (id),
  backup_support_worker_id uuid references public.support_workers (id),
  shift_date date not null,
  start_time time not null,
  end_time time not null,
  location text,
  support_type text not null,
  service_type text,
  funding_line_item text,
  required_skills text[] not null default '{}',
  participant_preferences text,
  notes text,
  recurrence_pattern public.recurrence_pattern not null default 'once',
  recurrence_end_date date,
  status public.shift_status not null default 'draft',
  actual_start timestamptz,
  actual_end timestamptz,
  check_in_location text,
  check_out_location text,
  shift_notes text,
  shift_notes_submitted boolean not null default false,
  shift_notes_submitted_date timestamptz,
  notes_approved_by uuid references public.profiles (id),
  notes_approved_date timestamptz,
  hours_worked numeric,
  is_critical_support boolean not null default false,
  backup_required boolean not null default false,
  continuity_risk_flagged boolean not null default false,
  published_by uuid references public.profiles (id),
  published_date timestamptz,
  participant_approved boolean not null default false,
  participant_approval_date date,
  billing_approved boolean not null default false,
  billing_approved_date date,
  billing_approved_by uuid references public.profiles (id),
  billing_invoiced boolean not null default false,
  billing_invoice_date date,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  created_by uuid references public.profiles (id)
);

create index shift_assignments_org_id_idx on public.shift_assignments (org_id);
create index shift_assignments_participant_id_idx on public.shift_assignments (participant_id);
create index shift_assignments_support_worker_id_idx on public.shift_assignments (support_worker_id);
create index shift_assignments_shift_date_idx on public.shift_assignments (shift_date);

create trigger shift_assignments_set_updated_at
  before update on public.shift_assignments
  for each row execute function public.set_updated_at();

create table public.shift_reminder_log (
  id uuid primary key default gen_random_uuid(),
  shift_assignment_id uuid not null references public.shift_assignments (id) on delete cascade,
  type public.sms_log_type not null,
  recipient text,
  recipient_source public.sms_recipient_source not null default 'none',
  template_used text,
  message text,
  status public.sms_log_status not null,
  reason text,
  error text,
  sent_at timestamptz not null default now()
);

create index shift_reminder_log_shift_id_idx on public.shift_reminder_log (shift_assignment_id);

create table public.shift_swap_requests (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.organisations (id),
  requester_support_worker_id uuid not null references public.support_workers (id),
  requester_shift_id uuid not null references public.shift_assignments (id),
  target_support_worker_id uuid not null references public.support_workers (id),
  target_shift_id uuid references public.shift_assignments (id),
  message text,
  status public.request_status not null default 'pending',
  responded_at timestamptz,
  response_note text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index shift_swap_requests_org_id_idx on public.shift_swap_requests (org_id);

create trigger shift_swap_requests_set_updated_at
  before update on public.shift_swap_requests
  for each row execute function public.set_updated_at();

create table public.shift_cover_requests (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.organisations (id),
  shift_id uuid not null references public.shift_assignments (id),
  requester_support_worker_id uuid not null references public.support_workers (id),
  request_type public.cover_request_type not null default 'cover',
  target_support_worker_id uuid references public.support_workers (id),
  swap_shift_id uuid references public.shift_assignments (id),
  message text,
  status public.request_status not null default 'pending',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index shift_cover_requests_org_id_idx on public.shift_cover_requests (org_id);

create trigger shift_cover_requests_set_updated_at
  before update on public.shift_cover_requests
  for each row execute function public.set_updated_at();

create table public.staff_availability (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.organisations (id),
  support_worker_id uuid not null references public.support_workers (id),
  entry_type public.availability_entry_type not null default 'recurring',
  recurring_days integer[] not null default '{}',
  start_time time,
  end_time time,
  status public.availability_status not null default 'available',
  leave_start_date date,
  leave_end_date date,
  leave_reason public.leave_reason default 'annual_leave',
  notes text,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index staff_availability_org_id_idx on public.staff_availability (org_id);
create index staff_availability_support_worker_id_idx on public.staff_availability (support_worker_id);

create trigger staff_availability_set_updated_at
  before update on public.staff_availability
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- Shift notes (SupportSession)
-- ---------------------------------------------------------------------------

create table public.support_sessions (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.organisations (id),
  participant_id uuid not null references public.participants (id),
  shift_assignment_id uuid references public.shift_assignments (id),
  support_worker_id uuid not null references public.support_workers (id),
  service_date date,
  scheduled_start timestamptz not null,
  scheduled_end timestamptz,
  actual_start timestamptz,
  actual_end timestamptz,
  hours_of_support numeric,
  check_in_latitude numeric,
  check_in_longitude numeric,
  check_in_location_accuracy numeric,
  checkout_latitude numeric,
  checkout_longitude numeric,
  checkout_location_accuracy numeric,
  status public.session_status not null default 'scheduled',
  approval_status public.session_approval_status not null default 'pending_approval',
  admin_rejection_reason text,
  admin_approved_by uuid references public.profiles (id),
  admin_approved_date timestamptz,
  participant_confirmed_date timestamptz,
  participant_dispute_reason text,
  confirmation_email_sent boolean not null default false,
  ndis_service_code text,
  ndis_service_name text,
  note_template public.note_template not null default 'core',
  support_provided text,
  goals_addressed text,
  participant_mood public.participant_mood,
  progress_notes text,
  incidents_reported boolean not null default false,
  medication_administered boolean not null default false,
  medication_notes text,
  participant_feedback text,
  location text,
  next_session_notes text,
  participant_signature text,
  soap_subjective text,
  soap_objective text,
  soap_assessment text,
  soap_plan text,
  recovery_goals text,
  recovery_activities text,
  recovery_outcomes text,
  recovery_challenges text,
  recovery_next_steps text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index support_sessions_org_id_idx on public.support_sessions (org_id);
create index support_sessions_participant_id_idx on public.support_sessions (participant_id);
create index support_sessions_support_worker_id_idx on public.support_sessions (support_worker_id);

create trigger support_sessions_set_updated_at
  before update on public.support_sessions
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- Tasks
-- ---------------------------------------------------------------------------

create table public.tasks (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.organisations (id),
  title text not null,
  description text,
  participant_id uuid references public.participants (id),
  assigned_to_support_worker_id uuid not null references public.support_workers (id),
  assigned_by_profile_id uuid references public.profiles (id),
  due_date date,
  priority public.task_priority not null default 'medium',
  status public.task_status not null default 'pending',
  notes text,
  reminder_sent_at timestamptz,
  escalated_at timestamptz,
  escalated boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index tasks_org_id_idx on public.tasks (org_id);
create index tasks_assigned_to_idx on public.tasks (assigned_to_support_worker_id);

create trigger tasks_set_updated_at
  before update on public.tasks
  for each row execute function public.set_updated_at();

create table public.task_subtasks (
  id uuid primary key default gen_random_uuid(),
  task_id uuid not null references public.tasks (id) on delete cascade,
  title text not null,
  completed boolean not null default false,
  position integer not null default 0,
  created_at timestamptz not null default now()
);

create index task_subtasks_task_id_idx on public.task_subtasks (task_id);

-- ---------------------------------------------------------------------------
-- Messages
-- ---------------------------------------------------------------------------

create table public.messages (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.organisations (id),
  sender_profile_id uuid not null references public.profiles (id),
  recipient_profile_id uuid not null references public.profiles (id),
  subject text not null,
  content text not null,
  is_read boolean not null default false,
  read_at timestamptz,
  participant_id uuid references public.participants (id),
  priority public.message_priority not null default 'normal',
  thread_id uuid not null default gen_random_uuid(),
  created_at timestamptz not null default now()
);

create index messages_org_id_idx on public.messages (org_id);
create index messages_thread_id_idx on public.messages (thread_id);
create index messages_recipient_idx on public.messages (recipient_profile_id);
create index messages_sender_idx on public.messages (sender_profile_id);

-- ---------------------------------------------------------------------------
-- Notifications
-- ---------------------------------------------------------------------------

create table public.notifications (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.organisations (id),
  profile_id uuid not null references public.profiles (id),
  message text not null,
  type public.notification_type not null default 'general',
  priority public.notification_priority not null default 'medium',
  read boolean not null default false,
  related_entity_type text,
  related_entity_id uuid,
  action_url text,
  created_at timestamptz not null default now()
);

create index notifications_org_id_idx on public.notifications (org_id);
create index notifications_profile_id_idx on public.notifications (profile_id);

create table public.notification_preferences (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.organisations (id),
  profile_id uuid not null unique references public.profiles (id),
  shift_reminders_enabled boolean not null default true,
  notification_method public.notification_method not null default 'email',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create trigger notification_preferences_set_updated_at
  before update on public.notification_preferences
  for each row execute function public.set_updated_at();

create table public.notification_reminder_times (
  id uuid primary key default gen_random_uuid(),
  notification_preferences_id uuid not null references public.notification_preferences (id) on delete cascade,
  minutes_before integer not null,
  label text not null
);

create table public.notification_reminders_sent (
  id uuid primary key default gen_random_uuid(),
  notification_preferences_id uuid not null references public.notification_preferences (id) on delete cascade,
  shift_assignment_id uuid references public.shift_assignments (id),
  reminder_minutes integer,
  sent_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- Permissions: extend role_permissions to match lib/rbac/policy.ts
-- ---------------------------------------------------------------------------

insert into public.role_permissions (role, permission) values
  ('super_admin', 'shifts.manage'),
  ('super_admin', 'tasks.manage'),
  ('admin', 'shifts.manage'),
  ('admin', 'tasks.manage'),
  ('coordinator', 'shifts.manage'),
  ('coordinator', 'tasks.manage');

-- ---------------------------------------------------------------------------
-- Row Level Security
-- ---------------------------------------------------------------------------

alter table public.shift_assignments enable row level security;
alter table public.shift_reminder_log enable row level security;
alter table public.shift_swap_requests enable row level security;
alter table public.shift_cover_requests enable row level security;
alter table public.staff_availability enable row level security;
alter table public.support_sessions enable row level security;
alter table public.tasks enable row level security;
alter table public.task_subtasks enable row level security;
alter table public.messages enable row level security;
alter table public.notifications enable row level security;
alter table public.notification_preferences enable row level security;
alter table public.notification_reminder_times enable row level security;
alter table public.notification_reminders_sent enable row level security;

-- Shifts: admin/coordinator see the whole org; a support worker sees shifts
-- they're the primary or backup worker for; a participant (portal) sees
-- their own shifts.
create policy shift_assignments_select on public.shift_assignments
  for select
  using (
    (
      org_id = public.current_org()
      and (
        public.current_role_name() in ('admin', 'coordinator')
        or exists (
          select 1 from public.support_workers sw
          where sw.profile_id = auth.uid()
            and sw.id in (shift_assignments.support_worker_id, shift_assignments.backup_support_worker_id)
        )
        or exists (
          select 1 from public.participants p
          where p.id = shift_assignments.participant_id and p.profile_id = auth.uid()
        )
      )
    )
    or public.current_role_name() = 'super_admin'
  );

-- Write access is intentionally broad at the row level for the assigned
-- worker (they need to update check-in/out, status, and notes fields on
-- their own shift) — the app layer's Server Actions are the boundary that
-- restricts which fields a non-manager caller is allowed to send.
create policy shift_assignments_write on public.shift_assignments
  for all
  using (
    (
      org_id = public.current_org()
      and (
        public.has_permission(auth.uid(), 'shifts.manage')
        or exists (
          select 1 from public.support_workers sw
          where sw.id = shift_assignments.support_worker_id and sw.profile_id = auth.uid()
        )
      )
    )
    or public.current_role_name() = 'super_admin'
  );

create policy shift_reminder_log_select on public.shift_reminder_log
  for select
  using (
    exists (
      select 1 from public.shift_assignments sa
      where sa.id = shift_reminder_log.shift_assignment_id
        and (sa.org_id = public.current_org() or public.current_role_name() = 'super_admin')
    )
  );

create policy shift_reminder_log_write on public.shift_reminder_log
  for all
  using (
    exists (
      select 1 from public.shift_assignments sa
      where sa.id = shift_reminder_log.shift_assignment_id
        and (
          (sa.org_id = public.current_org() and public.has_permission(auth.uid(), 'shifts.manage'))
          or public.current_role_name() = 'super_admin'
        )
    )
  );

-- Swap/cover requests: whole-org visibility (shared coordination board);
-- writes allowed for participants to the request or shifts.manage holders.
create policy shift_swap_requests_select on public.shift_swap_requests
  for select
  using (org_id = public.current_org() or public.current_role_name() = 'super_admin');

create policy shift_swap_requests_write on public.shift_swap_requests
  for all
  using (
    (
      org_id = public.current_org()
      and (
        public.has_permission(auth.uid(), 'shifts.manage')
        or exists (
          select 1 from public.support_workers sw
          where sw.profile_id = auth.uid()
            and sw.id in (shift_swap_requests.requester_support_worker_id, shift_swap_requests.target_support_worker_id)
        )
      )
    )
    or public.current_role_name() = 'super_admin'
  );

create policy shift_cover_requests_select on public.shift_cover_requests
  for select
  using (org_id = public.current_org() or public.current_role_name() = 'super_admin');

create policy shift_cover_requests_write on public.shift_cover_requests
  for all
  using (
    (
      org_id = public.current_org()
      and (
        public.has_permission(auth.uid(), 'shifts.manage')
        or exists (
          select 1 from public.support_workers sw
          where sw.profile_id = auth.uid()
            and sw.id in (shift_cover_requests.requester_support_worker_id, shift_cover_requests.target_support_worker_id)
        )
      )
    )
    or public.current_role_name() = 'super_admin'
  );

-- Staff availability: org-wide read (the roster needs everyone's), write by
-- the worker themselves or a shifts.manage holder.
create policy staff_availability_select on public.staff_availability
  for select
  using (org_id = public.current_org() or public.current_role_name() = 'super_admin');

create policy staff_availability_write on public.staff_availability
  for all
  using (
    (
      org_id = public.current_org()
      and (
        public.has_permission(auth.uid(), 'shifts.manage')
        or exists (
          select 1 from public.support_workers sw
          where sw.id = staff_availability.support_worker_id and sw.profile_id = auth.uid()
        )
      )
    )
    or public.current_role_name() = 'super_admin'
  );

-- Support sessions (shift notes): admin/coordinator org-wide; the assigned
-- worker (writes the note); the participant (portal, read-only in practice
-- via app-layer, but RLS grants match shift visibility).
create policy support_sessions_select on public.support_sessions
  for select
  using (
    (
      org_id = public.current_org()
      and (
        public.current_role_name() in ('admin', 'coordinator')
        or exists (
          select 1 from public.support_workers sw
          where sw.id = support_sessions.support_worker_id and sw.profile_id = auth.uid()
        )
        or exists (
          select 1 from public.participants p
          where p.id = support_sessions.participant_id and p.profile_id = auth.uid()
        )
      )
    )
    or public.current_role_name() = 'super_admin'
  );

create policy support_sessions_write on public.support_sessions
  for all
  using (
    (
      org_id = public.current_org()
      and (
        public.current_role_name() in ('admin', 'coordinator')
        or exists (
          select 1 from public.support_workers sw
          where sw.id = support_sessions.support_worker_id and sw.profile_id = auth.uid()
        )
      )
    )
    or public.current_role_name() = 'super_admin'
  );

-- Tasks: admin/coordinator org-wide; assignee/assigner see their own.
create policy tasks_select on public.tasks
  for select
  using (
    (
      org_id = public.current_org()
      and (
        public.current_role_name() in ('admin', 'coordinator')
        or assigned_by_profile_id = auth.uid()
        or exists (
          select 1 from public.support_workers sw
          where sw.id = tasks.assigned_to_support_worker_id and sw.profile_id = auth.uid()
        )
      )
    )
    or public.current_role_name() = 'super_admin'
  );

create policy tasks_write on public.tasks
  for all
  using (
    (
      org_id = public.current_org()
      and (
        public.has_permission(auth.uid(), 'tasks.manage')
        or exists (
          select 1 from public.support_workers sw
          where sw.id = tasks.assigned_to_support_worker_id and sw.profile_id = auth.uid()
        )
      )
    )
    or public.current_role_name() = 'super_admin'
  );

create policy task_subtasks_select on public.task_subtasks
  for select
  using (
    exists (
      select 1 from public.tasks t where t.id = task_subtasks.task_id
    )
  );

create policy task_subtasks_write on public.task_subtasks
  for all
  using (
    exists (
      select 1 from public.tasks t
      where t.id = task_subtasks.task_id
        and (
          public.has_permission(auth.uid(), 'tasks.manage')
          or exists (
            select 1 from public.support_workers sw
            where sw.id = t.assigned_to_support_worker_id and sw.profile_id = auth.uid()
          )
        )
    )
  );

-- Messages: private between sender and recipient — no org-wide/manager
-- override, matching the app's actual internal-messaging behaviour.
create policy messages_select on public.messages
  for select
  using (sender_profile_id = auth.uid() or recipient_profile_id = auth.uid());

create policy messages_insert on public.messages
  for insert
  with check (org_id = public.current_org() and sender_profile_id = auth.uid());

create policy messages_update on public.messages
  for update
  using (recipient_profile_id = auth.uid() or sender_profile_id = auth.uid());

-- Notifications: any org member can create one for a teammate (e.g. task
-- assignment); only the owner can read/manage their own.
create policy notifications_select on public.notifications
  for select
  using (profile_id = auth.uid());

create policy notifications_insert on public.notifications
  for insert
  with check (org_id = public.current_org());

create policy notifications_update on public.notifications
  for update
  using (profile_id = auth.uid());

create policy notification_preferences_all on public.notification_preferences
  for all
  using (profile_id = auth.uid());

create policy notification_reminder_times_all on public.notification_reminder_times
  for all
  using (
    exists (
      select 1 from public.notification_preferences np
      where np.id = notification_reminder_times.notification_preferences_id and np.profile_id = auth.uid()
    )
  );

create policy notification_reminders_sent_all on public.notification_reminders_sent
  for all
  using (
    exists (
      select 1 from public.notification_preferences np
      where np.id = notification_reminders_sent.notification_preferences_id and np.profile_id = auth.uid()
    )
  );
