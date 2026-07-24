"use server";

import { revalidatePath } from "next/cache";
import { getIntake, createIntake, promoteIntakeToParticipant, updateIntake } from "@/lib/data/intakes";
import type { IntakeStatus } from "@/lib/data/types";
import { requireCurrentProfile } from "@/lib/current-profile";

export async function createIntakeAction(formData: FormData) {
  const { supabase, profile } = await requireCurrentProfile();
  if (!profile.org_id) throw new Error("No organisation on this profile.");

  await createIntake(supabase, profile.org_id, {
    name: String(formData.get("name") ?? ""),
    ndis_number: (formData.get("ndis_number") as string) || null,
    date_of_birth: (formData.get("date_of_birth") as string) || null,
    phone: (formData.get("phone") as string) || null,
    email: (formData.get("email") as string) || null,
    referral_source: (formData.get("referral_source") as string) || null,
    support_goals: (formData.get("support_goals") as string) || null,
    primary_diagnosis: (formData.get("primary_diagnosis") as string) || null,
    enquiry_date: (formData.get("enquiry_date") as string) || null,
  });

  revalidatePath("/intake");
}

const STATUS_ORDER: IntakeStatus[] = ["enquiry", "assessment", "approved", "onboarding", "active"];

export async function advanceIntakeStatusAction(id: string) {
  const { supabase } = await requireCurrentProfile();
  const intake = await getIntake(supabase, id);
  if (!intake) throw new Error("Intake not found.");

  const currentIndex = STATUS_ORDER.indexOf(intake.status);
  const nextStatus = STATUS_ORDER[currentIndex + 1];
  if (!nextStatus) return;

  if (nextStatus === "active") {
    await promoteIntakeToParticipant(supabase, intake);
  } else {
    await updateIntake(supabase, id, { status: nextStatus });
  }

  revalidatePath("/intake");
  revalidatePath(`/intake/${id}`);
}
