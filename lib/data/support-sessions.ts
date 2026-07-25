import type { SupabaseClient } from "@supabase/supabase-js";
import type { NewSupportSession, SupportSession } from "./types";

export interface SupportSessionWithNames extends SupportSession {
  participants: { id: string; name: string } | null;
  support_workers: { id: string; name: string } | null;
}

const SESSION_SELECT = "*, participants(id, name), support_workers(id, name)";

export async function listSupportSessions(
  supabase: SupabaseClient,
  filters: { approvalStatus?: string } = {}
): Promise<SupportSessionWithNames[]> {
  let query = supabase
    .from("support_sessions")
    .select(SESSION_SELECT)
    .order("scheduled_start", { ascending: false });

  if (filters.approvalStatus) {
    query = query.eq("approval_status", filters.approvalStatus);
  }

  const { data, error } = await query.returns<SupportSessionWithNames[]>();
  if (error) throw error;
  return data;
}

export async function listSupportSessionsForShiftIds(
  supabase: SupabaseClient,
  shiftAssignmentIds: string[]
): Promise<SupportSession[]> {
  if (shiftAssignmentIds.length === 0) return [];

  const { data, error } = await supabase
    .from("support_sessions")
    .select("*")
    .in("shift_assignment_id", shiftAssignmentIds)
    .returns<SupportSession[]>();
  if (error) throw error;
  return data;
}

export async function getSupportSessionForShift(
  supabase: SupabaseClient,
  shiftAssignmentId: string
): Promise<SupportSession | null> {
  const { data, error } = await supabase
    .from("support_sessions")
    .select("*")
    .eq("shift_assignment_id", shiftAssignmentId)
    .returns<SupportSession[]>()
    .maybeSingle();
  if (error) throw error;
  return data;
}

export async function createSupportSession(
  supabase: SupabaseClient,
  orgId: string,
  input: NewSupportSession
): Promise<SupportSession> {
  const { data, error } = await supabase
    .from("support_sessions")
    .insert({ ...input, org_id: orgId })
    .select("*")
    .returns<SupportSession[]>()
    .single();
  if (error) throw error;
  return data;
}

export async function updateSupportSession(
  supabase: SupabaseClient,
  id: string,
  patch: Partial<NewSupportSession>
): Promise<SupportSession> {
  const { data, error } = await supabase
    .from("support_sessions")
    .update(patch)
    .eq("id", id)
    .select("*")
    .returns<SupportSession[]>()
    .single();
  if (error) throw error;
  return data;
}
