"use client";

import { useTransition } from "react";
import { markExpenseClaimPaidAction, reviewExpenseClaimAction } from "./actions";

export default function ReviewButtons({ id, status }: { id: string; status: string }) {
  const [pending, startTransition] = useTransition();

  if (status === "pending") {
    return (
      <div className="flex gap-2">
        <button
          type="button"
          disabled={pending}
          onClick={() => startTransition(() => reviewExpenseClaimAction(id, "approved"))}
          className="rounded-md bg-green-700 px-2 py-1 text-xs font-medium text-white disabled:opacity-50"
        >
          Approve
        </button>
        <button
          type="button"
          disabled={pending}
          onClick={() => startTransition(() => reviewExpenseClaimAction(id, "rejected"))}
          className="rounded-md border px-2 py-1 text-xs font-medium hover:bg-gray-50 disabled:opacity-50"
        >
          Reject
        </button>
      </div>
    );
  }

  if (status === "approved") {
    return (
      <button
        type="button"
        disabled={pending}
        onClick={() => startTransition(() => markExpenseClaimPaidAction(id))}
        className="rounded-md border px-2 py-1 text-xs font-medium hover:bg-gray-50 disabled:opacity-50"
      >
        Mark paid
      </button>
    );
  }

  return null;
}
