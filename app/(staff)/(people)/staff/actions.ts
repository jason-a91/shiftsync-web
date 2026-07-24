"use server";

import { revalidatePath } from "next/cache";
import { createStaffMember } from "@/lib/data/staff";
import { inviteUser } from "@/lib/data/users";
import { requireCurrentProfile } from "@/lib/current-profile";

export async function inviteStaffMemberAction(formData: FormData) {
  const { supabase, profile } = await requireCurrentProfile();
  if (!profile.org_id) throw new Error("No organisation on this profile.");

  const email = String(formData.get("email") ?? "");
  const name = String(formData.get("name") ?? "");
  const ndisWorkerScreening = String(formData.get("ndis_worker_screening") ?? "");

  const newProfileId = await inviteUser(profile.org_id, "staff", email);

  await createStaffMember(supabase, profile.org_id, {
    name,
    profile_id: newProfileId,
    ndis_worker_screening: ndisWorkerScreening,
    role_title: (formData.get("role_title") as string) || null,
    phone: (formData.get("phone") as string) || null,
    employment_start_date: (formData.get("employment_start_date") as string) || null,
  });

  revalidatePath("/staff");
}
