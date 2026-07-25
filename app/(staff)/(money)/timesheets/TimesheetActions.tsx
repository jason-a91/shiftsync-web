"use client";

import { useState, useTransition } from "react";
import {
  approveTimesheetAction,
  markTimesheetPaidAction,
  rejectTimesheetAction,
  submitTimesheetAction,
} from "./actions";

export default function TimesheetActions({
  id,
  status,
  isOwner,
  canManage,
}: {
  id: string;
  status: string;
  isOwner: boolean;
  canManage: boolean;
}) {
  const [pending, startTransition] = useTransition();
  const [signature, setSignature] = useState("");
  const [reason, setReason] = useState("");
  const [mode, setMode] = useState<"idle" | "approving" | "rejecting">("idle");

  if (status === "draft" && isOwner) {
    return (
      <button
        type="button"
        disabled={pending}
        onClick={() => startTransition(() => submitTimesheetAction(id))}
        className="rounded-md bg-gray-900 px-3 py-1.5 text-sm font-medium text-white disabled:opacity-50"
      >
        {pending ? "Submitting…" : "Submit for approval"}
      </button>
    );
  }

  if (status === "submitted" && canManage) {
    if (mode === "approving") {
      return (
        <div className="flex items-center gap-2">
          <input
            value={signature}
            onChange={(e) => setSignature(e.target.value)}
            placeholder="Type your full name to sign"
            className="rounded-md border px-2 py-1 text-sm"
          />
          <button
            type="button"
            disabled={pending || !signature}
            onClick={() => startTransition(() => approveTimesheetAction(id, signature))}
            className="rounded-md bg-green-700 px-3 py-1.5 text-sm font-medium text-white disabled:opacity-50"
          >
            Confirm approval
          </button>
          <button type="button" onClick={() => setMode("idle")} className="text-sm text-gray-500">
            Cancel
          </button>
        </div>
      );
    }
    if (mode === "rejecting") {
      return (
        <div className="flex items-center gap-2">
          <input
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder="Reason"
            className="rounded-md border px-2 py-1 text-sm"
          />
          <button
            type="button"
            disabled={pending || !reason}
            onClick={() => startTransition(() => rejectTimesheetAction(id, reason))}
            className="rounded-md bg-red-600 px-3 py-1.5 text-sm font-medium text-white disabled:opacity-50"
          >
            Confirm reject
          </button>
          <button type="button" onClick={() => setMode("idle")} className="text-sm text-gray-500">
            Cancel
          </button>
        </div>
      );
    }
    return (
      <div className="flex gap-2">
        <button
          type="button"
          onClick={() => setMode("approving")}
          className="rounded-md bg-green-700 px-3 py-1.5 text-sm font-medium text-white"
        >
          Approve
        </button>
        <button
          type="button"
          onClick={() => setMode("rejecting")}
          className="rounded-md border px-3 py-1.5 text-sm font-medium hover:bg-gray-50"
        >
          Reject
        </button>
      </div>
    );
  }

  if (status === "approved" && canManage) {
    return (
      <button
        type="button"
        disabled={pending}
        onClick={() => startTransition(() => markTimesheetPaidAction(id))}
        className="rounded-md bg-gray-900 px-3 py-1.5 text-sm font-medium text-white disabled:opacity-50"
      >
        {pending ? "…" : "Mark paid"}
      </button>
    );
  }

  return null;
}
