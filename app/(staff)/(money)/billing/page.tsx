import Link from "next/link";
import Badge from "@/components/ui/Badge";
import { listInvoices } from "@/lib/data/invoices";
import { getXeroConnectionStatus } from "@/lib/data/xero-connection";
import { requireCurrentProfile } from "@/lib/current-profile";
import { can } from "@/lib/rbac/policy";
import InvoiceActions from "./InvoiceActions";

const STATUS_TONE = {
  draft: "gray",
  issued: "blue",
  pending: "amber",
  overdue: "red",
  paid: "green",
  partially_paid: "amber",
  cancelled: "red",
} as const;

export default async function BillingPage() {
  const { supabase, profile } = await requireCurrentProfile();
  const canManage = can(profile.role, "billing.manage");

  const [invoices, xeroStatus] = await Promise.all([
    listInvoices(supabase),
    profile.org_id ? getXeroConnectionStatus(supabase, profile.org_id) : Promise.resolve(null),
  ]);

  return (
    <div>
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold">Billing</h1>
          <p className="text-sm text-gray-500">{invoices.length} invoices</p>
        </div>
        {canManage && (
          <div className="text-sm">
            {xeroStatus?.status === "connected" ? (
              <Badge tone="green">Xero connected — {xeroStatus.tenant_name}</Badge>
            ) : (
              <a href="/api/xero/connect" className="rounded-md border px-3 py-1.5 font-medium hover:bg-gray-50">
                Connect to Xero
              </a>
            )}
          </div>
        )}
      </div>

      <div className="overflow-x-auto rounded-lg border">
        <table className="w-full text-left text-sm">
          <thead className="bg-gray-50 text-xs uppercase text-gray-500">
            <tr>
              <th className="px-4 py-2">Date</th>
              <th className="px-4 py-2">Participant</th>
              <th className="px-4 py-2">Total</th>
              <th className="px-4 py-2">Status</th>
              <th className="px-4 py-2">Xero</th>
              {canManage && <th className="px-4 py-2">Actions</th>}
            </tr>
          </thead>
          <tbody className="divide-y">
            {invoices.map((invoice) => (
              <tr key={invoice.id}>
                <td className="px-4 py-2">{invoice.invoice_date}</td>
                <td className="px-4 py-2">
                  <Link href={`/billing/${invoice.id}`} className="font-medium hover:underline">
                    {invoice.participants?.name ?? "Unknown"}
                  </Link>
                </td>
                <td className="px-4 py-2">${invoice.total_amount?.toFixed(2) ?? "0.00"}</td>
                <td className="px-4 py-2">
                  <Badge tone={STATUS_TONE[invoice.payment_status]}>{invoice.payment_status}</Badge>
                </td>
                <td className="px-4 py-2 text-xs text-gray-500">{invoice.xero_status.replace("_", " ")}</td>
                {canManage && (
                  <td className="px-4 py-2">
                    <InvoiceActions
                      id={invoice.id}
                      xeroApproved={invoice.xero_approved}
                      paymentStatus={invoice.payment_status}
                    />
                  </td>
                )}
              </tr>
            ))}
            {invoices.length === 0 && (
              <tr>
                <td colSpan={canManage ? 6 : 5} className="px-4 py-8 text-center text-gray-400">
                  No invoices yet — approve shifts on the Billing Approval page and generate invoices.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
