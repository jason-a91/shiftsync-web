"use server";

import { revalidatePath } from "next/cache";
import { inviteUser, isInvitableRole } from "@/lib/data/users";
import { requireCurrentProfile } from "@/lib/current-profile";
import { can } from "@/lib/rbac/policy";

export async function inviteUserAction(formData: FormData) {
  const { profile } = await requireCurrentProfile();
  if (!profile.org_id) throw new Error("No organisation on this profile.");
  if (!can(profile.role, "users.manage")) throw new Error("You don't have permission to invite users.");

  const email = String(formData.get("email") ?? "");
  const role = String(formData.get("role") ?? "staff");
  if (!isInvitableRole(role)) throw new Error("Invalid role.");

  await inviteUser(profile.org_id, profile.id, role, email);

  revalidatePath("/users");
}
