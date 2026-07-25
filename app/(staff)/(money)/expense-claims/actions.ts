"use server";

import { revalidatePath } from "next/cache";
import { createExpenseClaim, markExpenseClaimPaid, reviewExpenseClaim } from "@/lib/data/expense-claims";
import { getStaffMemberByProfileId } from "@/lib/data/staff";
import type { ExpenseType } from "@/lib/data/types";
import { requireCurrentProfile } from "@/lib/current-profile";

export async function createExpenseClaimAction(formData: FormData) {
  const { supabase, profile } = await requireCurrentProfile();
  if (!profile.org_id) throw new Error("No organisation on this profile.");

  const worker = await getStaffMemberByProfileId(supabase, profile.id);
  if (!worker) throw new Error("No staff record linked to your account.");

  const kilometresRaw = formData.get("kilometres") as string;
  const amountRaw = formData.get("amount") as string;

  await createExpenseClaim(supabase, profile.org_id, {
    submitter_support_worker_id: worker.id,
    expense_type: formData.get("expense_type") as ExpenseType,
    description: String(formData.get("description") ?? ""),
    expense_date: String(formData.get("expense_date") ?? ""),
    kilometres: kilometresRaw ? Number(kilometresRaw) : null,
    amount: amountRaw ? Number(amountRaw) : null,
  });

  revalidatePath("/expense-claims");
}

export async function reviewExpenseClaimAction(id: string, status: "approved" | "rejected", notes?: string) {
  const { supabase, profile } = await requireCurrentProfile();
  await reviewExpenseClaim(supabase, id, profile.id, status, notes);
  revalidatePath("/expense-claims");
}

export async function markExpenseClaimPaidAction(id: string) {
  const { supabase } = await requireCurrentProfile();
  await markExpenseClaimPaid(supabase, id);
  revalidatePath("/expense-claims");
}
