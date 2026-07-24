import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { createAdminClient } from "@/lib/supabase/admin";
import type { Profile, UserRole } from "./types";

export async function listOrgUsers(supabase: SupabaseClient, orgId: string): Promise<Profile[]> {
  const { data, error } = await supabase
    .from("profiles")
    .select("*")
    .eq("org_id", orgId)
    .order("full_name", { ascending: true })
    .returns<Profile[]>();
  if (error) throw error;
  return data;
}

// Invites a new teammate into the inviter's organisation. Uses Supabase's
// native admin invite flow rather than a separate PendingOrgAssignment
// table/queue: inviteUserByEmail creates the auth.users row and emails a
// signup link, passing `invited_org_id`/`invited_role` through user
// metadata — which the Phase 0 `handle_new_user` Postgres trigger already
// reads to link the new profile straight into the right org/role, so no
// extra plumbing is needed here beyond calling this one admin API.
export async function inviteUser(orgId: string, role: UserRole, email: string): Promise<string> {
  const admin = createAdminClient();
  const { data, error } = await admin.auth.admin.inviteUserByEmail(email, {
    data: { invited_org_id: orgId, invited_role: role },
  });
  if (error) throw error;
  return data.user.id;
}
