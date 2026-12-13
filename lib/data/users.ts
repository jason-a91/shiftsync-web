import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { createAdminClient } from "@/lib/supabase/admin";
import type { Profile } from "./types";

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

export const INVITABLE_ROLES = ["admin", "coordinator", "staff", "participant"] as const;
export type InvitableRole = (typeof INVITABLE_ROLES)[number];

export function isInvitableRole(role: string): role is InvitableRole {
  return (INVITABLE_ROLES as readonly string[]).includes(role);
}

// Invites a new teammate into the inviter's organisation.
//
// Authorisation lives in the server-written `invitations` table, NOT in the
// auth user's metadata: user metadata is writable by anyone holding the
// public anon key, so it must never decide which org/role a user lands in.
// The handle_new_user trigger (0009) looks the invitation up by email, and
// only honours it for users created through this admin invite API (which
// sets invited_at). `super_admin` can never be invited.
export async function inviteUser(
  orgId: string,
  invitedBy: string,
  role: InvitableRole,
  email: string
): Promise<string> {
  if (!isInvitableRole(role)) throw new Error("Invalid role.");
  const cleanEmail = email.trim().toLowerCase();
  if (!cleanEmail) throw new Error("Email is required.");

  const admin = createAdminClient();

  const { data: invitation, error: inviteRowError } = await admin
    .from("invitations")
    .insert({ org_id: orgId, email: cleanEmail, role, invited_by: invitedBy })
    .select("id")
    .single();
  if (inviteRowError) throw inviteRowError;

  const { data, error } = await admin.auth.admin.inviteUserByEmail(cleanEmail);
  if (error) {
    await admin.from("invitations").delete().eq("id", invitation.id);
    throw error;
  }
  return data.user.id;
}
