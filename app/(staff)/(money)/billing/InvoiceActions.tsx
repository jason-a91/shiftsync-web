"use client";

import { useTransition } from "react";
import { markInvoicePaidAction, setXeroApprovedAction } from "./actions";

export default function InvoiceActions({
  id,
  xeroApproved,
  paymentStatus,
}: {
  id: string;
  xeroApproved: boolean;
  paymentStatus: string;
}) {
  const [pending, startTransition] = useTransition();

  return (
    <div className="flex items-center gap-2">
      <label className="flex items-center gap-1 text-xs text-gray-600">
        <input
          type="checkbox"
          checked={xeroApproved}
          disabled={pending}
          onChange={(e) => startTransition(() => setXeroApprovedAction(id, e.target.checked))}
          className="h-4 w-4"
        />
        Approved for Xero
      </label>
      {paymentStatus !== "paid" && (
        <button
          type="button"
          disabled={pending}
          onClick={() => startTransition(() => markInvoicePaidAction(id))}
          className="rounded-md border px-2 py-1 text-xs font-medium hover:bg-gray-50 disabled:opacity-50"
        >
          Mark paid
        </button>
      )}
    </div>
  );
}
