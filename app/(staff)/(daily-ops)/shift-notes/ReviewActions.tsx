"use client";

import { useState, useTransition } from "react";
import { approveSessionAction, rejectSessionAction } from "./actions";

export default function ReviewActions({ id }: { id: string }) {
  const [pending, startTransition] = useTransition();
  const [rejecting, setRejecting] = useState(false);
  const [reason, setReason] = useState("");

  if (rejecting) {
    return (
      <div className="flex items-center gap-2">
        <input
          value={reason}
          onChange={(e) => setReason(e.target.value)}
          placeholder="Reason"
          className="rounded-md border px-2 py-1 text-xs"
        />
        <button
          type="button"
          disabled={pending || !reason}
          onClick={() => startTransition(() => rejectSessionAction(id, reason))}
          className="rounded-md bg-red-600 px-2 py-1 text-xs font-medium text-white disabled:opacity-50"
        >
          Confirm reject
        </button>
        <button type="button" onClick={() => setRejecting(false)} className="text-xs text-gray-500">
          Cancel
        </button>
      </div>
    );
  }

  return (
    <div className="flex gap-2">
      <button
        type="button"
        disabled={pending}
        onClick={() => startTransition(() => approveSessionAction(id))}
        className="rounded-md bg-green-700 px-2 py-1 text-xs font-medium text-white disabled:opacity-50"
      >
        Approve
      </button>
      <button
        type="button"
        disabled={pending}
        onClick={() => setRejecting(true)}
        className="rounded-md border px-2 py-1 text-xs font-medium hover:bg-gray-50 disabled:opacity-50"
      >
        Reject
      </button>
    </div>
  );
}
