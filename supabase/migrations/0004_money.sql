-- ShiftSync Phase 3: Money — billing, timesheets, expense claims, Xero.
--
-- Scope calls (documented, not silent): rate resolution is BillingRate-driven
-- with a simple weekday/Saturday/Sunday fallback multiplier, not a full
-- reproduction of Base44's hardcoded NDIS 2026-27 price-schedule tables with
-- public-holiday calendars and SCHADS loading bands — BillingRate was
-- already the source of truth ahead of the built-in table in the source
-- app, so an org that populates it gets accurate rates either way. Legacy
-- duplicate fields (Timesheet line items' `hourly_rate`/`amount` mirroring
-- `pay_rate`/`pay_amount`) and denormalized names are dropped per the
-- project's established normalize-and-join convention.
--
-- Xero OAuth tokens are real secrets and do not get plain columns: they're
-- stored in Supabase Vault, referenced from xero_connections by secret id,
-- and only readable/writable via the security-definer functions below,
-- grantable to service_role only (server-side code, never the browser).

-- ---------------------------------------------------------------------------
-- Enums
-- ---------------------------------------------------------------------------

create type public.invoice_payment_status as enum (
  'draft', 'issued', 'pending', 'overdue', 'paid', 'partially_paid', 'cancelled'
);
create type public.xero_sync_status as enum ('not_synced', 'synced', 'error');
create type public.timesheet_status as enum ('draft', 'submitted', 'approved', 'paid', 'rejected');
create type public.expense_type as enum (
  'travel_km', 'travel_toll', 'travel_parking', 'supplies', 'meals', 'other'
);
create type public.expense_status as enum ('pending', 'approved', 'rejected', 'paid');
create type public.xero_connection_status as enum ('connected', 'disconnected', 'error');
create type public.xero_line_amount_type as enum ('Exclusive', 'Inclusive', 'NoTax');
create type public.xero_invoice_status as enum ('DRAFT', 'SUBMITTED', 'AUTHORISED');

-- ---------------------------------------------------------------------------
-- Billing rates
-- ---------------------------------------------------------------------------

create table public.billing_rates (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.organisations (id),
  ndis_service_code text not null,
  ndis_service_name text not null,
  hourly_rate numeric not null,
  price_limit numeric,
  is_active boolean not null default true,
  effective_date date,
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (org_id, ndis_service_code)
);

create trigger billing_rates_set_updated_at
  before update on public.billing_rates
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- Invoices
-- ---------------------------------------------------------------------------

create table public.invoices (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.organisations (id),
  invoice_number text,
  participant_id uuid not null references public.participants (id),
  invoice_date date not null,
  period_start_date date not null,
  period_end_date date not null,
  subtotal numeric,
  tax_amount numeric not null default 0,
  total_amount numeric,
  payment_status public.invoice_payment_status not null default 'draft',
  due_date date,
  paid_date date,
  amount_paid numeric not null default 0,
  payment_reference text,
  notes text,
  generated_by uuid references public.profiles (id),
  xero_invoice_id text,
  xero_invoice_number text,
  xero_status public.xero_sync_status not null default 'not_synced',
  xero_sync_error text,
  xero_approved boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index invoices_org_id_idx on public.invoices (org_id);
create index invoices_participant_id_idx on public.invoices (participant_id);

create trigger invoices_set_updated_at
  before update on public.invoices
  for each row execute function public.set_updated_at();

create table public.invoice_line_items (
  id uuid primary key default gen_random_uuid(),
  invoice_id uuid not null references public.invoices (id) on delete cascade,
  shift_id uuid references public.shift_assignments (id),
  service_code text,
  service_name text,
  date date,
  hours numeric,
  hourly_rate numeric,
  amount numeric
);

create index invoice_line_items_invoice_id_idx on public.invoice_line_items (invoice_id);

-- ---------------------------------------------------------------------------
-- Timesheets
-- ---------------------------------------------------------------------------

create table public.timesheets (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.organisations (id),
  support_worker_id uuid not null references public.support_workers (id),
  period_start_date date not null,
  period_end_date date not null,
  period_label text,
  shift_count integer not null default 0,
  total_hours numeric not null default 0,
  hourly_rate numeric not null default 0,
  gross_pay numeric not null default 0,
  billable_total numeric not null default 0,
  margin numeric not null default 0,
  status public.timesheet_status not null default 'draft',
  submitted_by uuid references public.profiles (id),
  submitted_date timestamptz,
  approved_by uuid references public.profiles (id),
  approved_date date,
  manager_signature text,
  verification_notes text,
  rejected_reason text,
  pay_reference text,
  paid_date date,
  notes text,
  created_by uuid references public.profiles (id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (support_worker_id, period_start_date, period_end_date)
);

create index timesheets_org_id_idx on public.timesheets (org_id);
create index timesheets_support_worker_id_idx on public.timesheets (support_worker_id);

create trigger timesheets_set_updated_at
  before update on public.timesheets
  for each row execute function public.set_updated_at();

create table public.timesheet_line_items (
  id uuid primary key default gen_random_uuid(),
  timesheet_id uuid not null references public.timesheets (id) on delete cascade,
  shift_id uuid references public.shift_assignments (id),
  shift_date date,
  support_type text,
  start_time time,
  end_time time,
  actual_start timestamptz,
  actual_end timestamptz,
  hours numeric,
  rate_type text,
  ndis_rate numeric,
  ndis_amount numeric,
  pay_rate numeric,
  pay_amount numeric
);

create index timesheet_line_items_timesheet_id_idx on public.timesheet_line_items (timesheet_id);

create table public.timesheet_status_history (
  id uuid primary key default gen_random_uuid(),
  timesheet_id uuid not null references public.timesheets (id) on delete cascade,
  status text not null,
  action text,
  changed_by uuid references public.profiles (id),
  changed_date timestamptz not null default now(),
  signature text,
  notes text
);

create index timesheet_status_history_timesheet_id_idx on public.timesheet_status_history (timesheet_id);

-- ---------------------------------------------------------------------------
-- Expense claims
-- ---------------------------------------------------------------------------

create table public.expense_claims (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.organisations (id),
  claim_ref text,
  submitter_support_worker_id uuid not null references public.support_workers (id),
  expense_type public.expense_type not null default 'travel_km',
  description text not null,
  amount numeric,
  kilometres numeric,
  expense_date date not null,
  participant_id uuid references public.participants (id),
  receipt_url text,
  receipt_file_name text,
  status public.expense_status not null default 'pending',
  reviewed_by uuid references public.profiles (id),
  review_notes text,
  reviewed_date date,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index expense_claims_org_id_idx on public.expense_claims (org_id);
create index expense_claims_submitter_idx on public.expense_claims (submitter_support_worker_id);

create trigger expense_claims_set_updated_at
  before update on public.expense_claims
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- Xero connection (secrets in Vault, never a plain column)
-- ---------------------------------------------------------------------------

create table public.xero_connections (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null unique references public.organisations (id),
  tenant_id text,
  tenant_name text,
  sales_account_code text not null default '200',
  default_tax_type text not null default 'EXEMPTOUTPUT',
  line_amount_type public.xero_line_amount_type not null default 'Exclusive',
  branding_theme_id text,
  invoice_status_default public.xero_invoice_status not null default 'DRAFT',
  auto_push_enabled boolean not null default true,
  status public.xero_connection_status not null default 'disconnected',
  connected_by uuid references public.profiles (id),
  connected_at timestamptz,
  last_sync_at timestamptz,
  last_sync_status text,
  access_token_secret_id uuid,
  refresh_token_secret_id uuid,
  token_expires_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create trigger xero_connections_set_updated_at
  before update on public.xero_connections
  for each row execute function public.set_updated_at();

-- Called only from server-side Xero integration code using the service-role
-- client — never from the browser. Creates the Vault secrets on first
-- connect, rotates them on every token refresh thereafter.
create or replace function public.set_xero_tokens(
  p_org_id uuid,
  p_access_token text,
  p_refresh_token text,
  p_expires_at timestamptz
)
returns void
language plpgsql
security definer
set search_path = public, vault
as $$
declare
  v_existing record;
  v_access_id uuid;
  v_refresh_id uuid;
begin
  select access_token_secret_id, refresh_token_secret_id into v_existing
  from public.xero_connections where org_id = p_org_id;

  if v_existing.access_token_secret_id is not null then
    perform vault.update_secret(v_existing.access_token_secret_id, p_access_token);
    v_access_id := v_existing.access_token_secret_id;
  else
    v_access_id := vault.create_secret(p_access_token, 'xero_access_token_' || p_org_id::text);
  end if;

  if v_existing.refresh_token_secret_id is not null then
    perform vault.update_secret(v_existing.refresh_token_secret_id, p_refresh_token);
    v_refresh_id := v_existing.refresh_token_secret_id;
  else
    v_refresh_id := vault.create_secret(p_refresh_token, 'xero_refresh_token_' || p_org_id::text);
  end if;

  update public.xero_connections
  set access_token_secret_id = v_access_id,
      refresh_token_secret_id = v_refresh_id,
      token_expires_at = p_expires_at,
      status = 'connected'
  where org_id = p_org_id;
end;
$$;

revoke all on function public.set_xero_tokens(uuid, text, text, timestamptz) from public, authenticated, anon;
grant execute on function public.set_xero_tokens(uuid, text, text, timestamptz) to service_role;

-- Server-side only (service role) — decrypts and returns the current tokens
-- for a org's Xero connection so the integration client can check
-- expiry/refresh without ever putting the secret in a regular table/RLS path.
create or replace function public.get_xero_tokens(p_org_id uuid)
returns table (access_token text, refresh_token text, expires_at timestamptz)
language plpgsql
security definer
set search_path = public, vault
as $$
begin
  return query
  select
    (select decrypted_secret from vault.decrypted_secrets where id = xc.access_token_secret_id),
    (select decrypted_secret from vault.decrypted_secrets where id = xc.refresh_token_secret_id),
    xc.token_expires_at
  from public.xero_connections xc
  where xc.org_id = p_org_id;
end;
$$;

revoke all on function public.get_xero_tokens(uuid) from public, authenticated, anon;
grant execute on function public.get_xero_tokens(uuid) to service_role;

-- ---------------------------------------------------------------------------
-- Permissions: extend role_permissions to match lib/rbac/policy.ts
-- ---------------------------------------------------------------------------

insert into public.role_permissions (role, permission) values
  ('super_admin', 'billing.manage'),
  ('super_admin', 'timesheets.manage'),
  ('super_admin', 'expenses.manage'),
  ('admin', 'billing.manage'),
  ('admin', 'timesheets.manage'),
  ('admin', 'expenses.manage'),
  ('coordinator', 'billing.manage'),
  ('coordinator', 'timesheets.manage'),
  ('coordinator', 'expenses.manage');

-- ---------------------------------------------------------------------------
-- Row Level Security
-- ---------------------------------------------------------------------------

alter table public.billing_rates enable row level security;
alter table public.invoices enable row level security;
alter table public.invoice_line_items enable row level security;
alter table public.timesheets enable row level security;
alter table public.timesheet_line_items enable row level security;
alter table public.timesheet_status_history enable row level security;
alter table public.expense_claims enable row level security;
alter table public.xero_connections enable row level security;

create policy billing_rates_select on public.billing_rates
  for select
  using (org_id = public.current_org() or public.current_role_name() = 'super_admin');

create policy billing_rates_write on public.billing_rates
  for all
  using (
    (org_id = public.current_org() and public.has_permission(auth.uid(), 'billing.manage'))
    or public.current_role_name() = 'super_admin'
  );

-- Invoices: admin/coordinator org-wide; a participant (portal) sees only
-- their own invoices.
create policy invoices_select on public.invoices
  for select
  using (
    (
      org_id = public.current_org()
      and (
        public.current_role_name() in ('admin', 'coordinator')
        or exists (
          select 1 from public.participants p
          where p.id = invoices.participant_id and p.profile_id = auth.uid()
        )
      )
    )
    or public.current_role_name() = 'super_admin'
  );

create policy invoices_write on public.invoices
  for all
  using (
    (org_id = public.current_org() and public.has_permission(auth.uid(), 'billing.manage'))
    or public.current_role_name() = 'super_admin'
  );

create policy invoice_line_items_select on public.invoice_line_items
  for select
  using (
    exists (
      select 1 from public.invoices i
      where i.id = invoice_line_items.invoice_id
        and (
          i.org_id = public.current_org()
          and (
            public.current_role_name() in ('admin', 'coordinator')
            or exists (
              select 1 from public.participants p where p.id = i.participant_id and p.profile_id = auth.uid()
            )
          )
        )
        or public.current_role_name() = 'super_admin'
    )
  );

create policy invoice_line_items_write on public.invoice_line_items
  for all
  using (
    exists (
      select 1 from public.invoices i
      where i.id = invoice_line_items.invoice_id
        and (
          (i.org_id = public.current_org() and public.has_permission(auth.uid(), 'billing.manage'))
          or public.current_role_name() = 'super_admin'
        )
    )
  );

-- Timesheets: admin/coordinator manage; a worker sees + can update their own
-- (app layer restricts which fields a non-manager submission may change).
create policy timesheets_select on public.timesheets
  for select
  using (
    (
      org_id = public.current_org()
      and (
        public.current_role_name() in ('admin', 'coordinator')
        or exists (
          select 1 from public.support_workers sw
          where sw.id = timesheets.support_worker_id and sw.profile_id = auth.uid()
        )
      )
    )
    or public.current_role_name() = 'super_admin'
  );

create policy timesheets_write on public.timesheets
  for all
  using (
    (
      org_id = public.current_org()
      and (
        public.has_permission(auth.uid(), 'timesheets.manage')
        or exists (
          select 1 from public.support_workers sw
          where sw.id = timesheets.support_worker_id and sw.profile_id = auth.uid()
        )
      )
    )
    or public.current_role_name() = 'super_admin'
  );

create policy timesheet_line_items_select on public.timesheet_line_items
  for select
  using (
    exists (
      select 1 from public.timesheets t
      join public.support_workers sw on sw.id = t.support_worker_id
      where t.id = timesheet_line_items.timesheet_id
        and (
          (t.org_id = public.current_org() and (public.current_role_name() in ('admin', 'coordinator') or sw.profile_id = auth.uid()))
          or public.current_role_name() = 'super_admin'
        )
    )
  );

create policy timesheet_line_items_write on public.timesheet_line_items
  for all
  using (
    exists (
      select 1 from public.timesheets t
      where t.id = timesheet_line_items.timesheet_id
        and (
          (t.org_id = public.current_org() and public.has_permission(auth.uid(), 'timesheets.manage'))
          or public.current_role_name() = 'super_admin'
        )
    )
  );

create policy timesheet_status_history_select on public.timesheet_status_history
  for select
  using (
    exists (
      select 1 from public.timesheets t
      join public.support_workers sw on sw.id = t.support_worker_id
      where t.id = timesheet_status_history.timesheet_id
        and (
          (t.org_id = public.current_org() and (public.current_role_name() in ('admin', 'coordinator') or sw.profile_id = auth.uid()))
          or public.current_role_name() = 'super_admin'
        )
    )
  );

create policy timesheet_status_history_write on public.timesheet_status_history
  for all
  using (
    exists (
      select 1 from public.timesheets t
      where t.id = timesheet_status_history.timesheet_id
        and (
          (t.org_id = public.current_org() and public.has_permission(auth.uid(), 'timesheets.manage'))
          or public.current_role_name() = 'super_admin'
        )
    )
  );

-- Expense claims: admin/coordinator manage all; a worker sees + creates
-- their own, but only manage-capability holders can approve/reject/pay
-- (worker write access is restricted to their own not-yet-reviewed claims).
create policy expense_claims_select on public.expense_claims
  for select
  using (
    (
      org_id = public.current_org()
      and (
        public.current_role_name() in ('admin', 'coordinator')
        or exists (
          select 1 from public.support_workers sw
          where sw.id = expense_claims.submitter_support_worker_id and sw.profile_id = auth.uid()
        )
      )
    )
    or public.current_role_name() = 'super_admin'
  );

create policy expense_claims_write on public.expense_claims
  for all
  using (
    (
      org_id = public.current_org()
      and (
        public.has_permission(auth.uid(), 'expenses.manage')
        or (
          status = 'pending'
          and exists (
            select 1 from public.support_workers sw
            where sw.id = expense_claims.submitter_support_worker_id and sw.profile_id = auth.uid()
          )
        )
      )
    )
    or public.current_role_name() = 'super_admin'
  );

-- Xero connection: financial-integration config/secrets — admin/coordinator
-- (billing.manage) only, no general staff visibility.
create policy xero_connections_select on public.xero_connections
  for select
  using (
    (org_id = public.current_org() and public.has_permission(auth.uid(), 'billing.manage'))
    or public.current_role_name() = 'super_admin'
  );

create policy xero_connections_write on public.xero_connections
  for all
  using (
    (org_id = public.current_org() and public.has_permission(auth.uid(), 'billing.manage'))
    or public.current_role_name() = 'super_admin'
  );
