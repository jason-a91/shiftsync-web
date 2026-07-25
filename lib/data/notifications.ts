import type { SupabaseClient } from "@supabase/supabase-js";
import type { Notification, NotificationType } from "./types";

export async function listNotifications(
  supabase: SupabaseClient,
  profileId: string
): Promise<Notification[]> {
  const { data, error } = await supabase
    .from("notifications")
    .select("*")
    .eq("profile_id", profileId)
    .order("created_at", { ascending: false })
    .returns<Notification[]>();
  if (error) throw error;
  return data;
}

export async function createNotification(
  supabase: SupabaseClient,
  orgId: string,
  profileId: string,
  message: string,
  type: NotificationType = "general"
): Promise<void> {
  const { error } = await supabase
    .from("notifications")
    .insert({ org_id: orgId, profile_id: profileId, message, type });
  if (error) throw error;
}

export async function markNotificationRead(supabase: SupabaseClient, id: string): Promise<void> {
  const { error } = await supabase.from("notifications").update({ read: true }).eq("id", id);
  if (error) throw error;
}

export async function markAllNotificationsRead(
  supabase: SupabaseClient,
  profileId: string
): Promise<void> {
  const { error } = await supabase
    .from("notifications")
    .update({ read: true })
    .eq("profile_id", profileId)
    .eq("read", false);
  if (error) throw error;
}
