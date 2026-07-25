"use server";

import { revalidatePath } from "next/cache";
import {
  approveTimesheet,
  generateTimesheetsForPeriod,
  markTimesheetPaid,
  rejectTimesheet,
  submitTimesheet,
} from "@/lib/data/timesheets";
import { requireCurrentProfile } from "@/lib/current-profile";

export async function generateTimesheetsAction(formData: FormData) {
  const { supabase, profile } = await requireCurrentProfile();
  if (!profile.org_id) throw new Error("No organisation on this profile.");

  const periodStart = String(formData.get("period_start") ?? "");
  const periodEnd = String(formData.get("period_end") ?? "");

  const result = await generateTimesheetsForPeriod(supabase, profile.org_id, periodStart, periodEnd);
  revalidatePath("/timesheets");
  return result;
}

export async function submitTimesheetAction(id: string) {
  const { supabase, profile } = await requireCurrentProfile();
  await submitTimesheet(supabase, id, profile.id);
  revalidatePath("/timesheets");
  revalidatePath(`/timesheets/${id}`);
}

export async function approveTimesheetAction(id: string, signature: string) {
  const { supabase, profile } = await requireCurrentProfile();
  await approveTimesheet(supabase, id, profile.id, signature);
  revalidatePath("/timesheets");
  revalidatePath(`/timesheets/${id}`);
}

export async function rejectTimesheetAction(id: string, reason: string) {
  const { supabase, profile } = await requireCurrentProfile();
  await rejectTimesheet(supabase, id, profile.id, reason);
  revalidatePath("/timesheets");
  revalidatePath(`/timesheets/${id}`);
}

export async function markTimesheetPaidAction(id: string) {
  const { supabase, profile } = await requireCurrentProfile();
  await markTimesheetPaid(supabase, id, profile.id);
  revalidatePath("/timesheets");
  revalidatePath(`/timesheets/${id}`);
}
