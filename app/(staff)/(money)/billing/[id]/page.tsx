import { notFound } from "next/navigation";
import Badge from "@/components/ui/Badge";
import { getInvoiceWithLineItems } from "@/lib/data/invoices";
import { requireCurrentProfile } from "@/lib/current-profile";
import { can } from "@/lib/rbac/policy";
import InvoiceActions from "../InvoiceActions";

export default async function InvoiceDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { supabase, profile } = await requireCurrentProfile();
  const { invoice, lineItems } = await getInvoiceWithLineItems(supabase, id);
  if (!invoice) notFound();

  const canManage = can(profile.role, "billing.manage");

  return (
    <div className="max-w-2xl">
      <div className="mb-6 flex items-start justify-between">
        <div>
          <h1 className="text-2xl font-semibold">{invoice.participants?.name ?? "Unknown participant"}</h1>
          <p className="text-sm text-gray-500">NDIS {invoice.participants?.ndis_number}</p>
        </div>
        <Badge tone="blue">{invoice.payment_status}</Badge>
      </div>

      {canManage && (
        <div className="mb-4">
          <InvoiceActions id={invoice.id} xeroApproved={invoice.xero_approved} paymentStatus={invoice.payment_status} />
        </div>
      )}

      <div className="overflow-x-auto rounded-lg border">
        <table className="w-full text-left text-sm">
          <thead className="bg-gray-50 text-xs uppercase text-gray-500">
            <tr>
              <th className="px-4 py-2">Date</th>
              <th className="px-4 py-2">Service</th>
              <th className="px-4 py-2">Hours</th>
              <th className="px-4 py-2">Rate</th>
              <th className="px-4 py-2">Amount</th>
            </tr>
          </thead>
          <tbody className="divide-y">
            {lineItems.map((li) => (
              <tr key={li.id}>
                <td className="px-4 py-2">{li.date}</td>
                <td className="px-4 py-2">{li.service_name}</td>
                <td className="px-4 py-2">{li.hours}</td>
                <td className="px-4 py-2">${li.hourly_rate?.toFixed(2)}</td>
                <td className="px-4 py-2">${li.amount?.toFixed(2)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="mt-4 flex justify-end gap-6 text-sm">
        <div>
          <span className="text-gray-500">Subtotal</span> ${invoice.subtotal?.toFixed(2) ?? "0.00"}
        </div>
        <div>
          <span className="text-gray-500">GST</span> ${invoice.tax_amount.toFixed(2)}
        </div>
        <div className="font-semibold">
          <span className="text-gray-500 font-normal">Total</span> ${invoice.total_amount?.toFixed(2) ?? "0.00"}
        </div>
      </div>

      {invoice.xero_sync_error && (
        <p className="mt-4 text-sm text-red-600">Xero sync error: {invoice.xero_sync_error}</p>
      )}
    </div>
  );
}
