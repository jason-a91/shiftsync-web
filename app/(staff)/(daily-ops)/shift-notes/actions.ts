"use server";

import { revalidatePath } from "next/cache";
import { updateSupportSession } from "@/lib/data/support-sessions";
import { requireCurrentProfile } from "@/lib/current-profile";

export async function approveSessionAction(id: string) {
  const { supabase, profile } = await requireCurrentProfile();
  await updateSupportSession(supabase, id, {
    approval_status: "approved",
    admin_approved_by: profile.id,
    admin_approved_date: new Date().toISOString(),
  });
  revalidatePath("/shift-notes");
}

export async function rejectSessionAction(id: string, reason: string) {
  const { supabase } = await requireCurrentProfile();
  await updateSupportSession(supabase, id, {
    approval_status: "rejected",
    admin_rejection_reason: reason,
  });
  revalidatePath("/shift-notes");
}
