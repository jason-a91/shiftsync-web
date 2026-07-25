import "server-only";
import { createAdminClient } from "@/lib/supabase/admin";
import { xeroFetch } from "./client";

interface XeroConnectionSettings {
  sales_account_code: string;
  default_tax_type: string;
  line_amount_type: string;
  invoice_status_default: string;
  branding_theme_id: string | null;
}

// Pushes one ShiftSync invoice to Xero as a draft (or whatever
// invoice_status_default the org has configured). Mirrors the payload shape
// Base44's pushInvoiceToXero/generateDailyInvoices used, so an org's Xero
// chart-of-accounts/tax-type settings behave the same way after migration.
export async function pushInvoiceToXero(orgId: string, invoiceId: string): Promise<void> {
  const admin = createAdminClient();

  const { data: connection, error: connectionError } = await admin
    .from("xero_connections")
    .select("sales_account_code, default_tax_type, line_amount_type, invoice_status_default, branding_theme_id")
    .eq("org_id", orgId)
    .returns<XeroConnectionSettings[]>()
    .maybeSingle();
  if (connectionError) throw connectionError;
  if (!connection) throw new Error(`No Xero connection for org ${orgId}.`);

  const { data: invoice, error: invoiceError } = await admin
    .from("invoices")
    .select("*, participants(name, ndis_number)")
    .eq("id", invoiceId)
    .single();
  if (invoiceError) throw invoiceError;

  const { data: lineItems, error: lineItemsError } = await admin
    .from("invoice_line_items")
    .select("*")
    .eq("invoice_id", invoiceId);
  if (lineItemsError) throw lineItemsError;

  const participant = invoice.participants as { name: string; ndis_number: string } | null;

  const payload = {
    Type: "ACCREC",
    Contact: { Name: participant?.name ?? "Unknown participant" },
    Date: invoice.invoice_date,
    DueDate: invoice.due_date ?? invoice.invoice_date,
    LineAmountTypes: connection.line_amount_type,
    Reference: `${invoice.invoice_number ?? invoice.id} / NDIS ${participant?.ndis_number ?? ""}`,
    Status: connection.invoice_status_default,
    ...(connection.branding_theme_id ? { BrandingThemeID: connection.branding_theme_id } : {}),
    LineItems: (lineItems ?? []).map((li) => ({
      Description: `${li.service_name ?? "Support"} (${li.service_code ?? "—"}) — ${li.date}`,
      Quantity: li.hours,
      UnitAmount: li.hourly_rate,
      AccountCode: connection.sales_account_code,
      TaxType: connection.default_tax_type,
    })),
  };

  const response = await xeroFetch(orgId, "/api.xro/2.0/Invoices", {
    method: "POST",
    body: JSON.stringify(payload),
  });

  const body = await response.json();

  if (!response.ok) {
    await admin
      .from("invoices")
      .update({ xero_status: "error", xero_sync_error: JSON.stringify(body).slice(0, 2000) })
      .eq("id", invoiceId);
    throw new Error(`Xero invoice push failed: ${response.status}`);
  }

  const xeroInvoice = body.Invoices?.[0];
  await admin
    .from("invoices")
    .update({
      xero_invoice_id: xeroInvoice?.InvoiceID ?? null,
      xero_invoice_number: xeroInvoice?.InvoiceNumber ?? null,
      xero_status: "synced",
      xero_sync_error: null,
    })
    .eq("id", invoiceId);
}
