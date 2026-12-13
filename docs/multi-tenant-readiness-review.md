# ShiftSync multi-tenant readiness review

Reviewed: Supabase migrations 0001–0008, RLS policies, auth/proxy, server actions, API routes, Xero integration, data layer, `tools/behaviour-analyser`. Static review only, nothing was run against a live database, so each finding below should be reproduced against a test project before and after fixing.

**Verdict: not ready for a second organisation.** The tenancy *design* is sound (every table has `org_id`, RLS is on everywhere, Xero secrets are in Vault, storage is org-prefixed). But three database-level holes let any logged-in or even anonymous user break out of their organisation, and those must be fixed before another organisation signs up, or really before this is exposed to the internet at all.

---

## P0: cross-tenant breaches (fix before anyone else signs up)

### 1. Anyone can sign themselves into any organisation as any role, including super_admin
`0001_foundation.sql` `handle_new_user()` trusts `raw_user_meta_data.invited_org_id` / `invited_role`. That metadata is **client-controlled**: `supabase.auth.signUp({ options: { data: {...} } })` from the browser console (the anon key is public) writes it. An attacker signs up with `invited_org_id = <your org uuid>` and `invited_role = 'super_admin'`, gets a profile in your org with full access, bypassing the org-approval gate. `user_role` includes `super_admin`, so they can also become a platform-wide operator, and `super_admin` bypasses every tenant policy. Org UUIDs are not secret (they appear in storage paths and URLs).

**Fix:** never read authorisation data from `raw_user_meta_data`. Use `raw_app_meta_data` (only the service role can set it; `inviteUserByEmail` can't set it, so set it with `admin.auth.admin.updateUserById` after invite) or, better, an `invitations` table (token, org_id, role, email, expires_at, used_at) that the trigger looks up by the invitee's email. Invites must also refuse `super_admin`.

### 2. Any user can promote themselves or move themselves to another org
`profiles_update_self`: `for update using (id = auth.uid())`, with no column restriction and (for UPDATE, `WITH CHECK` defaults to `USING`) no constraint on the new values. From the browser, `supabase.from('profiles').update({ role: 'super_admin', org_id: '<other org>' }).eq('id', myId)` succeeds. Role and org are read straight from `profiles` by `current_org()`/`current_role_name()`, so this is instant full cross-tenant access.

**Fix:** revoke UPDATE on `profiles` from `authenticated` and grant it only on harmless columns (`full_name`), or add a `BEFORE UPDATE` trigger that rejects changes to `role`/`org_id`/`email` unless the caller is the service role. Role changes go through an admin server action with an explicit permission check.

### 3. An org admin can approve their own org and change their own plan
`organisations_update` lets anyone with `organisations.manage` update their org row, including `status` (pending → approved), `approved_by`, `subscription_plan`, `trial_end_date`. Self-approval defeats the manual vetting you rely on. Same fix style: column-level grants or a trigger; status/plan fields only changeable by the platform.

### 4. Platform "super_admin" is an ordinary tenant role with unrestricted read of every customer's health data
Every policy has `or current_role_name() = 'super_admin'`. For a SaaS selling to other providers, you (the operator) reading their participants' diagnoses, NDIS numbers, shift notes and care instructions is a privacy/contractual problem, and a compromised operator account exposes everyone. Also the role is assignable inside the tenant enum (see #1).

**Fix:** move platform operators to a separate `platform_admins` table (not a tenant role), drop the `super_admin` branches from tenant-data policies, and give support staff an explicit, time-limited, logged "support access" grant per org that the customer can see.

### 4b. Portal participants can read other people's private data inside their own org
Several SELECT policies check only `org_id = current_org()` and never the role, so a participant (external client/family member) logged into the portal can query them directly through the REST API: `profiles_select` (every staff and participant name and email), `client_intakes_select` plus `client_intake_emergency_contacts` and `client_intake_matched_workers` (other prospective clients' intake and emergency-contact records), `support_workers_select` and `support_worker_training_select` (staff directory, screening and training details), `staff_availability_select`, `shift_swap_requests_select`, `shift_cover_requests_select`, `billing_rates_select`. This breaks client-to-client privacy even with perfect org isolation. **Fix:** add `current_role_name() in ('admin','coordinator','staff')` to these policies (the pattern `documents_select` already uses), and give participants an explicit minimal view for anything they genuinely need.

---

## P1: isolation gaps that need fixing before launch

5. **Messages and notifications can target other orgs.** `messages_insert` only checks the *sender's* org, so `recipient_profile_id` can be any profile in any org (spam / phishing from inside the platform, and the recipient's name/email are exposed through the `profiles!…` join). `notifications_insert` allows inserting for any `profile_id`. Add `recipient in same org` checks (via a `SECURITY DEFINER` helper).
6. **Cross-tenant foreign keys.** Child rows reference parents by id only (`shift_assignments.participant_id`, `support_worker_id`, `invoices.participant_id`, `timesheets…`). RLS checks the row's own `org_id`, not that the referenced parent is in the same org, so a user can create a shift/invoice/task in their org pointing at another org's participant UUID. Add composite uniqueness `(org_id, id)` on parents and composite FKs `(org_id, participant_id)` on children, or a trigger.
7. **Org auto-creation on sign-up with a manual approval step that does not exist.** `/organisations` is a placeholder page ("lands in Phase 1"), so there is currently no way to approve a new org: every new customer would be stuck on `/pending-approval`. Anonymous sign-up also lets anyone mass-create orgs (spam/abuse). Needed: platform admin console, CAPTCHA/rate limiting, email verification enforced.
8. **Worker-level write policies are row-wide.** `shift_assignments_write`, `timesheets_write`, `tasks_write`, `support_sessions_write` let the assigned worker UPDATE any column (the comments say the app layer restricts fields). A worker can call the API directly and change pay-relevant fields, status, or approval flags. Use column grants / `WITH CHECK` per column, or RPC functions for worker actions (clock in/out).
9. **Server actions lean entirely on RLS and take ids from the client** (`updateParticipant(supabase, id, …)`, `markInvoicePaid(id)`, `setInvoiceXeroApproved(id)`, `inviteUserAction`). That's safe only while every RLS policy is perfect. `inviteUserAction`/`inviteStaffMemberAction` perform **no permission check at all**: any staff or participant account can invite users into the org and choose the role (including `super_admin`, per #1). Add `can(role, 'users.manage')` and a role allow-list.
10. **`pushInvoiceToXero(orgId, invoiceId)` uses the service-role client and never verifies the invoice belongs to `orgId`.** Not wired to a caller yet, but when it is, a forged invoice id leaks another org's invoice into the caller's Xero (and the reverse). Always `.eq('org_id', orgId)` on service-role reads/writes. Treat every `createAdminClient()` call as needing an explicit org filter.
11. **`getDb()` (Drizzle over `DATABASE_URL`) connects as a role that bypasses RLS.** Currently unused by app code, but the first person to use it for a query silently disables tenant isolation. Either delete it from runtime paths (keep Drizzle for migrations only) or wrap it in a transaction that sets the user's JWT claims / `SET ROLE authenticated`.
12. **One profile = one org.** `profiles.org_id` is a single FK and `auth.users.email` is unique, so a clinician, contractor or support worker who works for two of your customers cannot exist. Plan an `org_memberships (profile_id, org_id, role)` table and an "active org" in the session before you onboard a second customer whose staff overlap with a first.

---

## P2: product, compliance and operations

13. **Hardcoded single-tenant branding/content.** Login page says "Behaviour & Wellbeing Clinic". Org logo/SMS template columns exist in the schema but no settings UI uses them. NDIS-specific concepts (NDIS number, NDIS worker screening, EXEMPTOUTPUT tax default, "NDIS" in Xero references) are baked in. Fine if you're selling to NDIS providers only. Say so explicitly, because it defines your market.
14. **Trial/subscription not enforced.** `subscription_plan` and `trial_end_date` exist but nothing checks them, and there is no payment integration (Stripe etc.), seat limits, or plan gating.
15. **No audit trail.** For health/disability data you need append-only logs of who viewed/changed participants, shift notes, care instructions, role changes, org approvals and super-admin access. None exists.
16. **No automated tests.** Zero tests, and CI only runs lint/tsc/build. Tenant isolation needs a pgTAP/SQL or Vitest suite that signs in as user A (org 1) and asserts it can't read/write/escape into org 2 on *every* table, run in CI against a local Supabase.
17. **Schema is defined twice** (Drizzle schema + hand-written SQL migrations), so they can drift. Pick the SQL migrations as the source of truth, or generate them. Also `custom_access_token_hook` is dead code and should be removed.
18. **Legal/privacy.** Participant data is health information under the Privacy Act (APPs) and the NDIS Practice Standards. You'll need: a Terms of Service, Privacy Policy, a Data Processing Agreement for customers, an incident/breach response process (Notifiable Data Breaches), data export and deletion on offboarding, a data-residency statement (pick an AU Supabase region), and a subprocessor list (Supabase, Vercel, Anthropic, Twilio, Resend, Xero, Slack). Sending participant text to the Anthropic API needs customer consent/disclosure per org.
19. **Xero:** one shared Xero app is fine, but uncertified Xero apps are capped at a small number of connected organisations (currently 25, verify with Xero), so plan for app certification before growing. OAuth state handling is correct.
20. **Shared sender identity.** `.env.example` has a single Twilio number and Resend key. Unless that changes per org, customer B's clients receive SMS and email from your clinic's number or domain. Plan per-org sender config.
21. **Operational basics missing:** rate limiting on auth/API, security headers (CSP, HSTS), error monitoring, backups/restore drills (Supabase PITR), staging environment with separate Supabase project, secrets rotation, per-org rate/usage limits for AI and SMS costs, the cron route has only a health stub (shift reminders, invoice generation will need to loop per-org safely).

## Things already done well

- RLS enabled on every table (verified across 0001–0008). Parent tables carry `org_id not null`; 12 child tables (`task_subtasks`, `invoice_line_items`, `timesheet_line_items`, `timesheet_status_history`, `support_worker_training`, `client_intake_emergency_contacts`, `client_intake_matched_workers`, `onboarding_required_documents`, `onboarding_training_modules`, `shift_reminder_log`, `notification_reminder_times`, `notification_reminders_sent`) have no `org_id` and inherit isolation through a parent join in RLS. That works but is slower, easier to get wrong, and blocks per-org backup/export/deletion by `org_id`; consider denormalising `org_id` onto them (as 0005 did for `participant_staff_access`).
- Storage bucket is private, object policies are keyed on the caller's org folder, downloads go via 60 s signed URLs, and the upload action validates the path prefix.
- Xero tokens in Vault behind service-role-only functions; OAuth `state` cookie checked; `billing.manage` required.
- Role permissions mirrored between app and DB; route-group gating in `proxy.ts`; layouts don't trust the client.
- `server-only` guard on the service-role client.
- The Behaviour Analyser (`tools/behaviour-analyser`) is a separate local-only tool bound to 127.0.0.1 that stores clips in `%LOCALAPPDATA%`; it is not multi-tenant and has no auth. Keep it out of the hosted product (or rebuild it properly, with per-org storage) before offering it to customers.

## Repo hygiene before this becomes a product

`docs/` contains your clinic's business documents (quarterly reviews, staff emails, course drafts) and the untracked `profile-photo-*.png` files sit in the repo root. Keep them out of the product repository (move to a separate private location; the GitHub repo is `jason-a91/shiftsync-web`, so confirm it is private and check git history for anything sensitive).

## Suggested order of work

1. **Now (one migration, 1–2 days):** items 1–3, the participant-portal exposure (4b), messages/notifications (5), cross-tenant FKs (6), plus invite permission checks (9). Write the cross-tenant test suite (16) alongside so the fixes are proven.
2. Platform admin console + org approval + signup abuse protection (7), `platform_admins` and removal of super_admin from tenant policies (4).
3. Composite FKs (6), column-level write restrictions (8), memberships model (12).
4. Audit log (15), billing/plan enforcement (14), legal docs and data export/delete (18).
5. Per-org settings/branding (13), monitoring, staging, backups (20).
6. Move your own clinic's data into the platform as "org #1" last, once the isolation tests pass.

Until step 1 is done: **do not onboard other organisations, and consider whether existing production data is already exposed to anyone who has the anon key.**


---

## Status update: P0 items 1–4b fixed in code (not yet applied to your database)

- `supabase/migrations/0009_tenant_isolation_hardening.sql`: invitations table + trigger that ignores sign-up metadata, locked-down `profiles` and `organisations` columns, super_admin no longer cross-tenant, participant-role SELECT restrictions.
- App: `lib/data/users.ts` writes an `invitations` row before inviting (no more `invited_org_id` metadata); invite actions now check `users.manage` / `staff.manage` and refuse `super_admin`.
- Tests: `supabase/tests/tenant_isolation.sql` (45 checks, runs in a rolled-back transaction):
  `psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -f supabase/tests/tenant_isolation.sql` against a local/staging DB. Run it before every release.
- Still open: P1 items 5 onwards (messages/notifications recipient checks, composite FKs, worker column-level writes, org approval console, memberships, audit log, etc.). Platform-admin work must use the service role until a `platform_admins` table replaces the `super_admin` enum value.
- **Deploy order:** apply 0009 and deploy the app change together. If 0009 lands first, the old invite code (which relied on metadata) will create users in a new pending org instead of the inviter's org. If the app lands first, invites fail because `invitations` doesn't exist.
- Existing `super_admin` accounts (probably yours) now see only their own org in the app; that is intended.
