import type { SupabaseClient } from "@supabase/supabase-js";
import type { ExpenseClaim, NewExpenseClaim } from "./types";

export interface ExpenseClaimWithNames extends ExpenseClaim {
  support_workers: { id: string; name: string } | null;
  participants: { id: string; name: string } | null;
}

const EXPENSE_SELECT = "*, support_workers(id, name), participants(id, name)";

export async function listExpenseClaims(supabase: SupabaseClient): Promise<ExpenseClaimWithNames[]> {
  const { data, error } = await supabase
    .from("expense_claims")
    .select(EXPENSE_SELECT)
    .order("expense_date", { ascending: false })
    .returns<ExpenseClaimWithNames[]>();
  if (error) throw error;
  return data;
}

const KM_RATE = 0.96;

export async function createExpenseClaim(
  supabase: SupabaseClient,
  orgId: string,
  input: NewExpenseClaim
): Promise<ExpenseClaim> {
  const amount =
    input.expense_type === "travel_km" && input.kilometres
      ? Math.round(input.kilometres * KM_RATE * 100) / 100
      : input.amount;

  const { data, error } = await supabase
    .from("expense_claims")
    .insert({
      ...input,
      org_id: orgId,
      amount,
      claim_ref: `EXP-${Date.now().toString().slice(-6)}`,
    })
    .select("*")
    .returns<ExpenseClaim[]>()
    .single();
  if (error) throw error;
  return data;
}

export async function reviewExpenseClaim(
  supabase: SupabaseClient,
  id: string,
  reviewerProfileId: string,
  status: "approved" | "rejected",
  notes?: string
): Promise<void> {
  const { error } = await supabase
    .from("expense_claims")
    .update({
      status,
      reviewed_by: reviewerProfileId,
      reviewed_date: new Date().toISOString().slice(0, 10),
      review_notes: notes ?? null,
    })
    .eq("id", id);
  if (error) throw error;
}

export async function markExpenseClaimPaid(supabase: SupabaseClient, id: string): Promise<void> {
  const { error } = await supabase.from("expense_claims").update({ status: "paid" }).eq("id", id);
  if (error) throw error;
}
