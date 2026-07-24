"use server";

import { revalidatePath } from "next/cache";
import { inviteUser } from "@/lib/data/users";
import type { UserRole } from "@/lib/data/types";
import { requireCurrentProfile } from "@/lib/current-profile";

export async function inviteUserAction(formData: FormData) {
  const { profile } = await requireCurrentProfile();
  if (!profile.org_id) throw new Error("No organisation on this profile.");

  const email = String(formData.get("email") ?? "");
  const role = String(formData.get("role") ?? "staff") as UserRole;

  await inviteUser(profile.org_id, role, email);

  revalidatePath("/users");
}
