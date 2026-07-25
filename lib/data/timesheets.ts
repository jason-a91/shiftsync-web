import type { SupabaseClient } from "@supabase/supabase-js";
import { resolveNdisRate } from "./billing-rates";
import type { Timesheet, TimesheetLineItem } from "./types";

export interface TimesheetWithWorker extends Timesheet {
  support_workers: { id: string; name: string; base_pay_rate: number | null } | null;
}

export async function listTimesheets(
  supabase: SupabaseClient,
  filters: { status?: string } = {}
): Promise<TimesheetWithWorker[]> {
  let query = supabase
    .from("timesheets")
    .select("*, support_workers(id, name, base_pay_rate)")
    .order("period_start_date", { ascending: false });

  if (filters.status) query = query.eq("status", filters.status);

  const { data, error } = await query.returns<TimesheetWithWorker[]>();
  if (error) throw error;
  return data;
}

export async function getTimesheetWithLineItems(
  supabase: SupabaseClient,
  id: string
): Promise<{ timesheet: TimesheetWithWorker | null; lineItems: TimesheetLineItem[] }> {
  const [timesheetRes, lineItemsRes] = await Promise.all([
    supabase
      .from("timesheets")
      .select("*, support_workers(id, name, base_pay_rate)")
      .eq("id", id)
      .returns<TimesheetWithWorker[]>()
      .maybeSingle(),
    supabase.from("timesheet_line_items").select("*").eq("timesheet_id", id).returns<TimesheetLineItem[]>(),
  ]);
  if (timesheetRes.error) throw timesheetRes.error;
  if (lineItemsRes.error) throw lineItemsRes.error;
  return { timesheet: timesheetRes.data, lineItems: lineItemsRes.data ?? [] };
}

interface PayableShiftRow {
  id: string;
  support_worker_id: string;
  shift_date: string;
  support_type: string;
  service_type: string | null;
  start_time: string;
  end_time: string;
  actual_start: string | null;
  actual_end: string | null;
  hours_worked: number | null;
}

const LOADING_MULTIPLIER: Record<string, number> = {
  weekday_daytime: 1.0,
  saturday: 1.25,
  sunday: 1.5,
  public_holiday: 2.5,
};

function rateTypeForDate(dateIso: string): string {
  const day = new Date(`${dateIso}T00:00:00Z`).getUTCDay();
  if (day === 0) return "sunday";
  if (day === 6) return "saturday";
  return "weekday_daytime";
}

function hoursForShift(shift: PayableShiftRow): number {
  if (shift.hours_worked) return shift.hours_worked;
  if (shift.actual_start && shift.actual_end) {
    const ms = new Date(shift.actual_end).getTime() - new Date(shift.actual_start).getTime();
    return Math.round((ms / 3_600_000) * 100) / 100;
  }
  const [sh, sm] = shift.start_time.split(":").map(Number);
  const [eh, em] = shift.end_time.split(":").map(Number);
  return Math.round(((eh * 60 + em - (sh * 60 + sm)) / 60) * 100) / 100;
}

// Groups billing_approved shifts that haven't yet been rolled into a
// timesheet, one timesheet per support worker for the given period —
// mirrors Base44's generateFortnightlyTimesheets. Idempotent: a worker who
// already has a timesheet for this exact period is skipped (matches the
// unique(support_worker_id, period_start_date, period_end_date) constraint).
export async function generateTimesheetsForPeriod(
  supabase: SupabaseClient,
  orgId: string,
  periodStartDate: string,
  periodEndDate: string
): Promise<{ timesheetsCreated: number }> {
  const { data: shifts, error } = await supabase
    .from("shift_assignments")
    .select(
      "id, support_worker_id, shift_date, support_type, service_type, start_time, end_time, actual_start, actual_end, hours_worked, support_workers(base_pay_rate)"
    )
    .eq("org_id", orgId)
    .eq("billing_approved", true)
    .neq("status", "payroll_ready")
    .gte("shift_date", periodStartDate)
    .lte("shift_date", periodEndDate)
    .returns<Array<PayableShiftRow & { support_workers: { base_pay_rate: number | null } | null }>>();
  if (error) throw error;
  if (!shifts || shifts.length === 0) return { timesheetsCreated: 0 };

  const byWorker = new Map<string, typeof shifts>();
  for (const shift of shifts) {
    const list = byWorker.get(shift.support_worker_id) ?? [];
    list.push(shift);
    byWorker.set(shift.support_worker_id, list);
  }

  let timesheetsCreated = 0;

  for (const [supportWorkerId, workerShifts] of byWorker) {
    const { data: existing } = await supabase
      .from("timesheets")
      .select("id")
      .eq("support_worker_id", supportWorkerId)
      .eq("period_start_date", periodStartDate)
      .eq("period_end_date", periodEndDate)
      .maybeSingle();
    if (existing) continue;

    const basePayRate = workerShifts[0].support_workers?.base_pay_rate ?? 30;

    const lineItems = await Promise.all(
      workerShifts.map(async (shift) => {
        const hours = hoursForShift(shift);
        const rateType = rateTypeForDate(shift.shift_date);
        const payRate = basePayRate * (LOADING_MULTIPLIER[rateType] ?? 1);
        const { rate: ndisRate } = await resolveNdisRate(supabase, orgId, {
          serviceCode: shift.service_type,
          shiftDate: shift.shift_date,
        });
        return {
          shift_id: shift.id,
          shift_date: shift.shift_date,
          support_type: shift.support_type,
          start_time: shift.start_time,
          end_time: shift.end_time,
          actual_start: shift.actual_start,
          actual_end: shift.actual_end,
          hours,
          rate_type: rateType,
          ndis_rate: ndisRate,
          ndis_amount: Math.round(hours * ndisRate * 100) / 100,
          pay_rate: Math.round(payRate * 100) / 100,
          pay_amount: Math.round(hours * payRate * 100) / 100,
        };
      })
    );

    const totalHours = lineItems.reduce((sum, li) => sum + li.hours, 0);
    const grossPay = lineItems.reduce((sum, li) => sum + li.pay_amount, 0);
    const billableTotal = lineItems.reduce((sum, li) => sum + li.ndis_amount, 0);

    const { data: timesheet, error: insertError } = await supabase
      .from("timesheets")
      .insert({
        org_id: orgId,
        support_worker_id: supportWorkerId,
        period_start_date: periodStartDate,
        period_end_date: periodEndDate,
        period_label: `${periodStartDate} – ${periodEndDate}`,
        shift_count: workerShifts.length,
        total_hours: totalHours,
        hourly_rate: totalHours > 0 ? Math.round((grossPay / totalHours) * 100) / 100 : 0,
        gross_pay: Math.round(grossPay * 100) / 100,
        billable_total: Math.round(billableTotal * 100) / 100,
        margin: Math.round((billableTotal - grossPay) * 100) / 100,
      })
      .select("id")
      .returns<{ id: string }[]>()
      .single();
    if (insertError) throw insertError;

    const { error: lineItemsError } = await supabase
      .from("timesheet_line_items")
      .insert(lineItems.map((li) => ({ ...li, timesheet_id: timesheet.id })));
    if (lineItemsError) throw lineItemsError;

    const { error: shiftUpdateError } = await supabase
      .from("shift_assignments")
      .update({ status: "payroll_ready" })
      .in(
        "id",
        workerShifts.map((s) => s.id)
      );
    if (shiftUpdateError) throw shiftUpdateError;

    timesheetsCreated += 1;
  }

  return { timesheetsCreated };
}

async function appendStatusHistory(
  supabase: SupabaseClient,
  timesheetId: string,
  status: string,
  action: string,
  changedBy: string,
  signature?: string,
  notes?: string
) {
  const { error } = await supabase.from("timesheet_status_history").insert({
    timesheet_id: timesheetId,
    status,
    action,
    changed_by: changedBy,
    signature: signature ?? null,
    notes: notes ?? null,
  });
  if (error) throw error;
}

export async function submitTimesheet(supabase: SupabaseClient, id: string, profileId: string): Promise<void> {
  const { error } = await supabase
    .from("timesheets")
    .update({ status: "submitted", submitted_by: profileId, submitted_date: new Date().toISOString() })
    .eq("id", id);
  if (error) throw error;
  await appendStatusHistory(supabase, id, "submitted", "submitted", profileId);
}

export async function approveTimesheet(
  supabase: SupabaseClient,
  id: string,
  profileId: string,
  signature: string
): Promise<void> {
  const { error } = await supabase
    .from("timesheets")
    .update({
      status: "approved",
      approved_by: profileId,
      approved_date: new Date().toISOString().slice(0, 10),
      manager_signature: signature,
    })
    .eq("id", id);
  if (error) throw error;
  await appendStatusHistory(supabase, id, "approved", "approved", profileId, signature);
}

export async function rejectTimesheet(
  supabase: SupabaseClient,
  id: string,
  profileId: string,
  reason: string
): Promise<void> {
  const { error } = await supabase.from("timesheets").update({ status: "rejected", rejected_reason: reason }).eq("id", id);
  if (error) throw error;
  await appendStatusHistory(supabase, id, "rejected", "rejected", profileId, undefined, reason);
}

export async function markTimesheetPaid(supabase: SupabaseClient, id: string, profileId: string): Promise<void> {
  const { error } = await supabase
    .from("timesheets")
    .update({ status: "paid", paid_date: new Date().toISOString().slice(0, 10) })
    .eq("id", id);
  if (error) throw error;
  await appendStatusHistory(supabase, id, "paid", "marked_paid", profileId);
}
