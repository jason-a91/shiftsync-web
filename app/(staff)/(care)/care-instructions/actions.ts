"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import {
  acknowledgeInstruction,
  createInstruction,
  deleteInstruction,
  getInstruction,
  listAllocatedWorkers,
  updateInstruction,
} from "@/lib/data/care-instructions";
import { createNotification } from "@/lib/data/notifications";
import { getParticipant } from "@/lib/data/participants";
import { requireCurrentProfile } from "@/lib/current-profile";
import { can } from "@/lib/rbac/policy";

const schema = z.object({
  participant_id: z.string().uuid("Choose a participant"),
  title: z.string().trim().min(1, "Title is required").max(200),
  body: z.string().trim().min(1, "Instructions can't be empty").max(10000),
  audience: z.enum(["all", "support_worker", "therapy_assistant"]),
  review_date: z.string().nullable(),
});

async function requireManager() {
  const ctx = await requireCurrentProfile();
  if (!can(ctx.profile.role, "instructions.manage")) {
    throw new Error("You don't have permission to manage care instructions.");
  }
  if (!ctx.profile.org_id) throw new Error("No organisation on this profile.");
  return { ...ctx, orgId: ctx.profile.org_id };
}

export async function saveInstructionAction(id: string | null, formData: FormData) {
  const { supabase, profile, orgId } = await requireManager();
  const publish = formData.get("intent") === "publish";

  const parsed = schema.parse({
    participant_id: String(formData.get("participant_id") ?? ""),
    title: formData.get("title"),
    body: formData.get("body"),
    audience: formData.get("audience") || "all",
    review_date: String(formData.get("review_date") ?? "") || null,
  });

  let saved;
  if (id) {
    const existing = await getInstruction(supabase, id);
    if (!existing) throw new Error("Instruction not found.");
    // The participant is fixed once created; refresh the stored name in case they were renamed.
    const participant = await getParticipant(supabase, existing.participant_id);
    saved = await updateInstruction(
      supabase,
      existing,
      {
        participant_name: participant?.name ?? existing.participant_name,
        title: parsed.title,
        body: parsed.body,
        audience: parsed.audience,
        review_date: parsed.review_date,
      },
      publish
    );
  } else {
    const participant = await getParticipant(supabase, parsed.participant_id);
    if (!participant) throw new Error("Participant not found.");
    saved = await createInstruction(
      supabase,
      orgId,
      profile.id,
      { ...parsed, participant_name: participant.name },
      publish
    );
  }

  if (publish) {
    // Tell every allocated worker there is something new to read. Best-effort:
    // the instruction is already live, so a failed notification shouldn't undo it.
    const allocated = (await listAllocatedWorkers(supabase, [saved.participant_id])).get(saved.participant_id) ?? [];
    await Promise.allSettled(
      allocated
        .filter((w) => w.profile_id !== profile.id)
        .map((w) =>
          createNotification(
            supabase,
            orgId,
            w.profile_id,
            `New care instructions to read: ${saved.title} (v${saved.version})`
          )
        )
    );
  }

  revalidatePath("/care-instructions");
}

export async function deleteInstructionAction(id: string) {
  const { supabase } = await requireManager();
  await deleteInstruction(supabase, id);
  revalidatePath("/care-instructions");
}

export async function acknowledgeInstructionAction(id: string, version: number) {
  const { supabase, profile } = await requireCurrentProfile();
  if (!profile.org_id) throw new Error("No organisation on this profile.");
  await acknowledgeInstruction(supabase, profile.org_id, profile.id, id, version);
  revalidatePath("/care-instructions");
  revalidatePath("/my-workday");
}
