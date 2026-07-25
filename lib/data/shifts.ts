import type { SupabaseClient } from "@supabase/supabase-js";
import type {
  NewShiftAssignment,
  ShiftAssignment,
  ShiftCoverRequest,
  ShiftSwapRequest,
} from "./types";

export interface ShiftWithNames extends ShiftAssignment {
  participants: { id: string; name: string } | null;
  support_workers: { id: string; name: string } | null;
}

const SHIFT_SELECT = "*, participants(id, name), support_workers!shift_assignments_support_worker_id_fkey(id, name)";

export async function listShiftsForDate(
  supabase: SupabaseClient,
  date: string
): Promise<ShiftWithNames[]> {
  const { data, error } = await supabase
    .from("shift_assignments")
    .select(SHIFT_SELECT)
    .eq("shift_date", date)
    .order("start_time", { ascending: true })
    .returns<ShiftWithNames[]>();
  if (error) throw error;
  return data;
}

export async function listShiftsForSupportWorker(
  supabase: SupabaseClient,
  supportWorkerId: string,
  opts: { from?: string; to?: string } = {}
): Promise<ShiftWithNames[]> {
  let query = supabase
    .from("shift_assignments")
    .select(SHIFT_SELECT)
    .eq("support_worker_id", supportWorkerId)
    .order("shift_date", { ascending: true });

  if (opts.from) query = query.gte("shift_date", opts.from);
  if (opts.to) query = query.lte("shift_date", opts.to);

  const { data, error } = await query.returns<ShiftWithNames[]>();
  if (error) throw error;
  return data;
}

export async function listShifts(
  supabase: SupabaseClient,
  filters: { from?: string; to?: string; status?: string } = {}
): Promise<ShiftWithNames[]> {
  let query = supabase
    .from("shift_assignments")
    .select(SHIFT_SELECT)
    .order("shift_date", { ascending: true })
    .order("start_time", { ascending: true });

  if (filters.from) query = query.gte("shift_date", filters.from);
  if (filters.to) query = query.lte("shift_date", filters.to);
  if (filters.status) query = query.eq("status", filters.status);

  const { data, error } = await query.returns<ShiftWithNames[]>();
  if (error) throw error;
  return data;
}

const BILLABLE_STATUSES = [
  "completed",
  "checked_out",
  "notes_submitted",
  "manager_reviewed",
  "payroll_ready",
];

export async function listShiftsPendingBillingApproval(
  supabase: SupabaseClient
): Promise<ShiftWithNames[]> {
  const { data, error } = await supabase
    .from("shift_assignments")
    .select(SHIFT_SELECT)
    .eq("billing_approved", false)
    .in("status", BILLABLE_STATUSES)
    .order("shift_date", { ascending: false })
    .returns<ShiftWithNames[]>();
  if (error) throw error;
  return data;
}

export async function approveShiftsForBilling(
  supabase: SupabaseClient,
  shiftIds: string[],
  approvedBy: string
): Promise<void> {
  const { error } = await supabase
    .from("shift_assignments")
    .update({
      billing_approved: true,
      billing_approved_date: new Date().toISOString().slice(0, 10),
      billing_approved_by: approvedBy,
    })
    .in("id", shiftIds);
  if (error) throw error;
}

export async function getShift(supabase: SupabaseClient, id: string): Promise<ShiftWithNames | null> {
  const { data, error } = await supabase
    .from("shift_assignments")
    .select(SHIFT_SELECT)
    .eq("id", id)
    .returns<ShiftWithNames[]>()
    .maybeSingle();
  if (error) throw error;
  return data;
}

export async function createShift(
  supabase: SupabaseClient,
  orgId: string,
  input: NewShiftAssignment
): Promise<ShiftAssignment> {
  const { data, error } = await supabase
    .from("shift_assignments")
    .insert({ ...input, org_id: orgId })
    .select("*")
    .returns<ShiftAssignment[]>()
    .single();
  if (error) throw error;
  return data;
}

export async function updateShift(
  supabase: SupabaseClient,
  id: string,
  patch: Partial<NewShiftAssignment>
): Promise<ShiftAssignment> {
  const { data, error } = await supabase
    .from("shift_assignments")
    .update(patch)
    .eq("id", id)
    .select("*")
    .returns<ShiftAssignment[]>()
    .single();
  if (error) throw error;
  return data;
}

export async function clockIn(supabase: SupabaseClient, id: string): Promise<ShiftAssignment> {
  return updateShift(supabase, id, {
    status: "checked_in",
    actual_start: new Date().toISOString(),
  });
}

export async function clockOut(supabase: SupabaseClient, id: string): Promise<ShiftAssignment> {
  return updateShift(supabase, id, {
    status: "checked_out",
    actual_end: new Date().toISOString(),
  });
}

export interface SwapRequestWithNames extends ShiftSwapRequest {
  requester: { id: string; name: string } | null;
  target: { id: string; name: string } | null;
}

export async function listSwapRequests(supabase: SupabaseClient): Promise<SwapRequestWithNames[]> {
  const { data, error } = await supabase
    .from("shift_swap_requests")
    .select(
      "*, requester:support_workers!shift_swap_requests_requester_support_worker_id_fkey(id, name), target:support_workers!shift_swap_requests_target_support_worker_id_fkey(id, name)"
    )
    .order("created_at", { ascending: false })
    .returns<SwapRequestWithNames[]>();
  if (error) throw error;
  return data;
}

export async function respondToSwapRequest(
  supabase: SupabaseClient,
  id: string,
  status: "accepted" | "declined" | "cancelled"
): Promise<void> {
  const { error } = await supabase
    .from("shift_swap_requests")
    .update({ status, responded_at: new Date().toISOString() })
    .eq("id", id);
  if (error) throw error;
}

export interface CoverRequestWithNames extends ShiftCoverRequest {
  requester: { id: string; name: string } | null;
  target: { id: string; name: string } | null;
}

export async function listCoverRequests(supabase: SupabaseClient): Promise<CoverRequestWithNames[]> {
  const { data, error } = await supabase
    .from("shift_cover_requests")
    .select(
      "*, requester:support_workers!shift_cover_requests_requester_support_worker_id_fkey(id, name), target:support_workers!shift_cover_requests_target_support_worker_id_fkey(id, name)"
    )
    .order("created_at", { ascending: false })
    .returns<CoverRequestWithNames[]>();
  if (error) throw error;
  return data;
}

export async function respondToCoverRequest(
  supabase: SupabaseClient,
  id: string,
  status: "accepted" | "declined" | "cancelled"
): Promise<void> {
  const { error } = await supabase.from("shift_cover_requests").update({ status }).eq("id", id);
  if (error) throw error;
}
