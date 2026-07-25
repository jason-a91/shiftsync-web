import type { SupabaseClient } from "@supabase/supabase-js";
import { resolveNdisRate } from "./billing-rates";
import type { Invoice, InvoiceLineItem } from "./types";

export interface InvoiceWithParticipant extends Invoice {
  participants: { id: string; name: string; ndis_number: string } | null;
}

export async function listInvoices(
  supabase: SupabaseClient,
  filters: { participantId?: string } = {}
): Promise<InvoiceWithParticipant[]> {
  let query = supabase
    .from("invoices")
    .select("*, participants(id, name, ndis_number)")
    .order("invoice_date", { ascending: false });

  if (filters.participantId) {
    query = query.eq("participant_id", filters.participantId);
  }

  const { data, error } = await query.returns<InvoiceWithParticipant[]>();
  if (error) throw error;
  return data;
}

export async function getInvoiceWithLineItems(
  supabase: SupabaseClient,
  id: string
): Promise<{ invoice: InvoiceWithParticipant | null; lineItems: InvoiceLineItem[] }> {
  const [invoiceRes, lineItemsRes] = await Promise.all([
    supabase
      .from("invoices")
      .select("*, participants(id, name, ndis_number)")
      .eq("id", id)
      .returns<InvoiceWithParticipant[]>()
      .maybeSingle(),
    supabase.from("invoice_line_items").select("*").eq("invoice_id", id).returns<InvoiceLineItem[]>(),
  ]);
  if (invoiceRes.error) throw invoiceRes.error;
  if (lineItemsRes.error) throw lineItemsRes.error;
  return { invoice: invoiceRes.data, lineItems: lineItemsRes.data ?? [] };
}

interface ApprovedShiftRow {
  id: string;
  participant_id: string;
  shift_date: string;
  support_type: string;
  service_type: string | null;
  hours_worked: number | null;
  actual_start: string | null;
  actual_end: string | null;
  start_time: string;
  end_time: string;
}

function hoursForShift(shift: ApprovedShiftRow): number {
  if (shift.hours_worked) return shift.hours_worked;
  if (shift.actual_start && shift.actual_end) {
    const ms = new Date(shift.actual_end).getTime() - new Date(shift.actual_start).getTime();
    return Math.round((ms / 3_600_000) * 100) / 100;
  }
  const [sh, sm] = shift.start_time.split(":").map(Number);
  const [eh, em] = shift.end_time.split(":").map(Number);
  return Math.round((eh * 60 + em - (sh * 60 + sm)) / 60 * 100) / 100;
}

// Groups every billing_approved-but-not-yet-invoiced shift by
// participant + day and creates one invoice per group — the same grouping
// Base44's generateDailyInvoices used, just invoked on demand from the
// Billing Approval page rather than a nightly cron for now (a Vercel Cron
// route can call this same function later without changing it).
export async function generateInvoicesFromApprovedShifts(
  supabase: SupabaseClient,
  orgId: string
): Promise<{ invoicesCreated: number }> {
  const { data: shifts, error } = await supabase
    .from("shift_assignments")
    .select(
      "id, participant_id, shift_date, support_type, service_type, hours_worked, actual_start, actual_end, start_time, end_time"
    )
    .eq("org_id", orgId)
    .eq("billing_approved", true)
    .eq("billing_invoiced", false)
    .returns<ApprovedShiftRow[]>();
  if (error) throw error;
  if (!shifts || shifts.length === 0) return { invoicesCreated: 0 };

  const groups = new Map<string, ApprovedShiftRow[]>();
  for (const shift of shifts) {
    const key = `${shift.participant_id}::${shift.shift_date}`;
    const list = groups.get(key) ?? [];
    list.push(shift);
    groups.set(key, list);
  }

  let invoicesCreated = 0;
  const today = new Date().toISOString().slice(0, 10);

  for (const [key, groupShifts] of groups) {
    const [participantId, shiftDate] = key.split("::");

    const lineItems = await Promise.all(
      groupShifts.map(async (shift) => {
        const hours = hoursForShift(shift);
        const { rate, serviceCode, serviceName } = await resolveNdisRate(supabase, orgId, {
          serviceCode: shift.service_type,
          shiftDate: shift.shift_date,
        });
        return {
          shift_id: shift.id,
          service_code: serviceCode,
          service_name: serviceName ?? shift.support_type,
          date: shift.shift_date,
          hours,
          hourly_rate: rate,
          amount: Math.round(hours * rate * 100) / 100,
        };
      })
    );

    const subtotal = lineItems.reduce((sum, li) => sum + li.amount, 0);

    const { data: invoice, error: insertError } = await supabase
      .from("invoices")
      .insert({
        org_id: orgId,
        participant_id: participantId,
        invoice_date: today,
        period_start_date: shiftDate,
        period_end_date: shiftDate,
        subtotal,
        tax_amount: 0,
        total_amount: subtotal,
        payment_status: "draft",
      })
      .select("id")
      .returns<{ id: string }[]>()
      .single();
    if (insertError) throw insertError;

    const { error: lineItemsError } = await supabase
      .from("invoice_line_items")
      .insert(lineItems.map((li) => ({ ...li, invoice_id: invoice.id })));
    if (lineItemsError) throw lineItemsError;

    const { error: updateError } = await supabase
      .from("shift_assignments")
      .update({ billing_invoiced: true, billing_invoice_date: today })
      .in(
        "id",
        groupShifts.map((s) => s.id)
      );
    if (updateError) throw updateError;

    invoicesCreated += 1;
  }

  return { invoicesCreated };
}

export async function setInvoiceXeroApproved(
  supabase: SupabaseClient,
  id: string,
  approved: boolean
): Promise<void> {
  const { error } = await supabase.from("invoices").update({ xero_approved: approved }).eq("id", id);
  if (error) throw error;
}

export async function markInvoicePaid(supabase: SupabaseClient, id: string): Promise<void> {
  const { error } = await supabase
    .from("invoices")
    .update({ payment_status: "paid", paid_date: new Date().toISOString().slice(0, 10) })
    .eq("id", id);
  if (error) throw error;
}
