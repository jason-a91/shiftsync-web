"use server";

import { revalidatePath } from "next/cache";
import { createOnboarding, updateOnboarding, updateOnboardingDocumentStatus } from "@/lib/data/onboarding";
import type { OnboardingChecklistField } from "@/lib/data/types";
import { requireCurrentProfile } from "@/lib/current-profile";

export async function startOnboardingAction(formData: FormData) {
  const { supabase, profile } = await requireCurrentProfile();
  if (!profile.org_id) throw new Error("No organisation on this profile.");

  const supportWorkerId = String(formData.get("support_worker_id") ?? "");
  if (!supportWorkerId) throw new Error("Choose a staff member.");

  await createOnboarding(supabase, profile.org_id, {
    support_worker_id: supportWorkerId,
    role_title: (formData.get("role_title") as string) || null,
    start_date: (formData.get("start_date") as string) || null,
  });

  revalidatePath("/staff-onboarding");
}

export async function toggleChecklistItemAction(
  id: string,
  field: OnboardingChecklistField,
  value: boolean
) {
  const { supabase } = await requireCurrentProfile();
  await updateOnboarding(supabase, id, { [field]: value });
  revalidatePath("/staff-onboarding");
  revalidatePath(`/staff-onboarding/${id}`);
}

export async function updateDocumentStatusAction(
  onboardingId: string,
  documentId: string,
  status: "pending" | "uploaded" | "sent" | "signed" | "complete" | "not_required" | "expired"
) {
  const { supabase } = await requireCurrentProfile();
  await updateOnboardingDocumentStatus(supabase, documentId, status);
  revalidatePath(`/staff-onboarding/${onboardingId}`);
}

export async function approveRosterAction(id: string) {
  const { supabase } = await requireCurrentProfile();
  await updateOnboarding(supabase, id, {
    roster_approved: true,
    roster_blocked: false,
    onboarding_status: "approved",
    onboarding_completed: true,
  });
  revalidatePath("/staff-onboarding");
  revalidatePath(`/staff-onboarding/${id}`);
}
