"use server";

import { revalidatePath } from "next/cache";
import { createParticipant, updateParticipant } from "@/lib/data/participants";
import { requireCurrentProfile } from "@/lib/current-profile";

export async function createParticipantAction(formData: FormData) {
  const { supabase, profile } = await requireCurrentProfile();
  if (!profile.org_id) throw new Error("No organisation on this profile.");

  const ndisServicesRaw = String(formData.get("ndis_services") ?? "");

  await createParticipant(supabase, profile.org_id, {
    name: String(formData.get("name") ?? ""),
    ndis_number: String(formData.get("ndis_number") ?? ""),
    date_of_birth: (formData.get("date_of_birth") as string) || null,
    phone: (formData.get("phone") as string) || null,
    email: (formData.get("email") as string) || null,
    address: (formData.get("address") as string) || null,
    emergency_contact_name: (formData.get("emergency_contact_name") as string) || null,
    emergency_contact_phone: (formData.get("emergency_contact_phone") as string) || null,
    support_goals: (formData.get("support_goals") as string) || null,
    primary_diagnosis: (formData.get("primary_diagnosis") as string) || null,
    ndis_services: ndisServicesRaw
      ? ndisServicesRaw.split(",").map((s) => s.trim()).filter(Boolean)
      : [],
  });

  revalidatePath("/participants");
}

export async function toggleParticipantActiveAction(id: string, isActive: boolean) {
  const { supabase } = await requireCurrentProfile();
  await updateParticipant(supabase, id, { is_active: isActive });
  revalidatePath("/participants");
  revalidatePath(`/participants/${id}`);
}
