-- Removes the dependency on Supabase's "Customize Access Token (JWT) Claims"
-- Auth Hook (0001_foundation.sql's original plan) — that dashboard setting
-- turned out to be difficult to locate/enable across Supabase's UI
-- revisions, and requiring it as a manual first-launch step was needless
-- fragility for something we can just compute directly.
--
-- current_org()/current_role_name() now look up the caller's own row in
-- profiles via auth.uid() instead of reading auth.jwt() claims. They're
-- SECURITY DEFINER (owned by postgres, which bypasses RLS), so this lookup
-- doesn't re-trigger profiles' own RLS policies — no recursion, and no
-- circular dependency on the very claims these functions used to read.
-- Every other policy in the app calls these two functions rather than
-- reading auth.jwt() directly, so this is the only place that needed to
-- change. custom_access_token_hook is left in place (harmless, unused)
-- rather than dropped, in case a future phase wants it for something else.

create or replace function public.current_org()
returns uuid
language sql stable
security definer
set search_path = public
as $$
  select org_id from public.profiles where id = auth.uid()
$$;

create or replace function public.current_role_name()
returns text
language sql stable
security definer
set search_path = public
as $$
  select role::text from public.profiles where id = auth.uid()
$$;
