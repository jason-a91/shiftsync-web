"use server";

import { revalidatePath } from "next/cache";
import { markMessageRead, sendMessage } from "@/lib/data/messages";
import { requireCurrentProfile } from "@/lib/current-profile";

export async function sendMessageAction(formData: FormData) {
  const { supabase, profile } = await requireCurrentProfile();
  if (!profile.org_id) throw new Error("No organisation on this profile.");

  await sendMessage(supabase, profile.org_id, profile.id, {
    recipient_profile_id: String(formData.get("recipient_profile_id") ?? ""),
    subject: String(formData.get("subject") ?? ""),
    content: String(formData.get("content") ?? ""),
  });

  revalidatePath("/messages");
}

export async function replyToThreadAction(threadId: string, recipientProfileId: string, subject: string, formData: FormData) {
  const { supabase, profile } = await requireCurrentProfile();
  if (!profile.org_id) throw new Error("No organisation on this profile.");

  await sendMessage(supabase, profile.org_id, profile.id, {
    recipient_profile_id: recipientProfileId,
    subject,
    content: String(formData.get("content") ?? ""),
    thread_id: threadId,
  });

  revalidatePath(`/messages/${threadId}`);
}

export async function markReadAction(id: string) {
  const { supabase } = await requireCurrentProfile();
  await markMessageRead(supabase, id);
  revalidatePath("/messages");
}
