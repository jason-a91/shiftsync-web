# ShiftSync

Next.js + Supabase rebuild of ShiftSync, replacing the Base44-hosted platform. See
`../.claude/plans/inherited-knitting-steele.md` (or ask Claude) for the full migration
architecture and phased rollout plan. This repo currently covers **Phase 0: Foundation**.

## Stack

- Next.js (App Router) on Vercel
- Supabase (Postgres + Auth + Storage + RLS)
- Drizzle (typed schema/queries — `supabase/migrations/*.sql` is the source of truth for the
  actual database schema, including RLS policies)
- `@tanstack/react-query` for client-side data fetching

## Local setup

1. `npm install`
2. Copy `.env.example` to `.env.local` and fill in a Supabase project's URL/anon key and a
   Postgres `DATABASE_URL` (plus integration keys as later phases need them).
3. Apply `supabase/migrations/0001_foundation.sql` to that Supabase project (SQL editor, or the
   Supabase CLI once linked).
4. In the Supabase Dashboard: **Authentication → Hooks**, enable the "Custom Access Token" hook
   pointing at `public.custom_access_token_hook` (this can't be done from SQL).
5. `npm run dev`

## What's here (Phase 0)

- Multi-org tenancy + 5-role RBAC (`super_admin/admin/coordinator/staff/participant`) — see
  `lib/rbac/policy.ts`
- Supabase Auth: sign-up (creates a pending org), login, pending-approval gating — see
  `app/(auth)/`
- Route-group-gated app shell for staff (`app/(staff)/`) and the participant portal
  (`app/(portal)/`), enforced centrally in `proxy.ts` (Next.js's current name for what used to be
  `middleware.ts`)
- Placeholder pages for each of the 8 nav modules, filled in module-by-module in later phases

## Note on this machine's local build

This machine is Windows-on-ARM64. `npm install` has a known bug
([npm/cli#4828](https://github.com/npm/cli/issues/4828)) where it can install the wrong-arch
optional native binaries for `lightningcss`/`@tailwindcss/oxide` (Tailwind v4's CSS engine). If
`npm run build` fails with "Cannot find native binding" or a missing `*-win32-arm64-msvc` module,
run:

```bash
npm install lightningcss-win32-arm64-msvc@1.32.0 @tailwindcss/oxide-win32-arm64-msvc@4.3.3 --no-save --force
```

This doesn't affect CI (GitHub Actions runs on Linux x64) or Vercel deploys.

## Deploying

Push to GitHub, then import the repo in Vercel. Add the same environment variables from
`.env.example` in the Vercel project settings (Production + Preview).
