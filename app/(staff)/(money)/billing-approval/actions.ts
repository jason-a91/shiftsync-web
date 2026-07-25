"use server";

import { revalidatePath } from "next/cache";
import { approveShiftsForBilling } from "@/lib/data/shifts";
import { generateInvoicesFromApprovedShifts } from "@/lib/data/invoices";
import { requireCurrentProfile } from "@/lib/current-profile";

export async function approveShiftsAction(shiftIds: string[]) {
  const { supabase, profile } = await requireCurrentProfile();
  await approveShiftsForBilling(supabase, shiftIds, profile.id);
  revalidatePath("/billing-approval");
}

export async function generateInvoicesAction() {
  const { supabase, profile } = await requireCurrentProfile();
  if (!profile.org_id) throw new Error("No organisation on this profile.");
  const result = await generateInvoicesFromApprovedShifts(supabase, profile.org_id);
  revalidatePath("/billing-approval");
  revalidatePath("/billing");
  return result;
}
