"use server";

import { revalidatePath } from "next/cache";
import { createShift, respondToCoverRequest, respondToSwapRequest } from "@/lib/data/shifts";
import { requireCurrentProfile } from "@/lib/current-profile";

export async function createShiftAction(formData: FormData) {
  const { supabase, profile } = await requireCurrentProfile();
  if (!profile.org_id) throw new Error("No organisation on this profile.");

  await createShift(supabase, profile.org_id, {
    participant_id: String(formData.get("participant_id") ?? ""),
    support_worker_id: String(formData.get("support_worker_id") ?? ""),
    shift_date: String(formData.get("shift_date") ?? ""),
    start_time: String(formData.get("start_time") ?? ""),
    end_time: String(formData.get("end_time") ?? ""),
    support_type: String(formData.get("support_type") ?? ""),
    location: (formData.get("location") as string) || null,
    notes: (formData.get("notes") as string) || null,
    status: "published",
  });

  revalidatePath("/roster");
}

export async function respondToSwapAction(id: string, status: "accepted" | "declined") {
  const { supabase } = await requireCurrentProfile();
  await respondToSwapRequest(supabase, id, status);
  revalidatePath("/roster");
}

export async function respondToCoverAction(id: string, status: "accepted" | "declined") {
  const { supabase } = await requireCurrentProfile();
  await respondToCoverRequest(supabase, id, status);
  revalidatePath("/roster");
}
