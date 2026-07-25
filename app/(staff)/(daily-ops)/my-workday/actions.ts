"use server";

import { revalidatePath } from "next/cache";
import { getSupportSessionForShift, createSupportSession, updateSupportSession } from "@/lib/data/support-sessions";
import type { ParticipantMood } from "@/lib/data/types";
import { requireCurrentProfile } from "@/lib/current-profile";

export async function saveShiftNoteAction(
  shiftId: string,
  participantId: string,
  supportWorkerId: string,
  scheduledStart: string,
  formData: FormData
) {
  const { supabase, profile } = await requireCurrentProfile();
  if (!profile.org_id) throw new Error("No organisation on this profile.");

  const patch = {
    support_provided: (formData.get("support_provided") as string) || null,
    goals_addressed: (formData.get("goals_addressed") as string) || null,
    progress_notes: (formData.get("progress_notes") as string) || null,
    participant_mood: (formData.get("participant_mood") as ParticipantMood) || null,
    incidents_reported: formData.get("incidents_reported") === "on",
    medication_administered: formData.get("medication_administered") === "on",
  };

  const existing = await getSupportSessionForShift(supabase, shiftId);

  if (existing) {
    await updateSupportSession(supabase, existing.id, patch);
  } else {
    await createSupportSession(supabase, profile.org_id, {
      participant_id: participantId,
      support_worker_id: supportWorkerId,
      shift_assignment_id: shiftId,
      scheduled_start: scheduledStart,
      status: "completed",
      ...patch,
    });
  }

  revalidatePath("/my-workday");
}
