import type { SupabaseClient } from "@supabase/supabase-js";
import type { Message, NewMessage } from "./types";

export interface MessageWithNames extends Message {
  sender: { id: string; full_name: string | null; email: string } | null;
  recipient: { id: string; full_name: string | null; email: string } | null;
}

const MESSAGE_SELECT =
  "*, sender:profiles!messages_sender_profile_id_fkey(id, full_name, email), recipient:profiles!messages_recipient_profile_id_fkey(id, full_name, email)";

export async function listInbox(supabase: SupabaseClient, profileId: string): Promise<MessageWithNames[]> {
  const { data, error } = await supabase
    .from("messages")
    .select(MESSAGE_SELECT)
    .eq("recipient_profile_id", profileId)
    .order("created_at", { ascending: false })
    .returns<MessageWithNames[]>();
  if (error) throw error;
  return data;
}

export async function listSent(supabase: SupabaseClient, profileId: string): Promise<MessageWithNames[]> {
  const { data, error } = await supabase
    .from("messages")
    .select(MESSAGE_SELECT)
    .eq("sender_profile_id", profileId)
    .order("created_at", { ascending: false })
    .returns<MessageWithNames[]>();
  if (error) throw error;
  return data;
}

export async function listThread(supabase: SupabaseClient, threadId: string): Promise<MessageWithNames[]> {
  const { data, error } = await supabase
    .from("messages")
    .select(MESSAGE_SELECT)
    .eq("thread_id", threadId)
    .order("created_at", { ascending: true })
    .returns<MessageWithNames[]>();
  if (error) throw error;
  return data;
}

export async function sendMessage(
  supabase: SupabaseClient,
  orgId: string,
  senderProfileId: string,
  input: NewMessage
): Promise<Message> {
  const { data, error } = await supabase
    .from("messages")
    .insert({ ...input, org_id: orgId, sender_profile_id: senderProfileId })
    .select("*")
    .returns<Message[]>()
    .single();
  if (error) throw error;
  return data;
}

export async function markMessageRead(supabase: SupabaseClient, id: string): Promise<void> {
  const { error } = await supabase
    .from("messages")
    .update({ is_read: true, read_at: new Date().toISOString() })
    .eq("id", id);
  if (error) throw error;
}
