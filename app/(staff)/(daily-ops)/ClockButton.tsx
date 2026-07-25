"use client";

import { useTransition } from "react";
import { clockInAction, clockOutAction } from "./shift-actions";

export default function ClockButton({ shiftId, status }: { shiftId: string; status: string }) {
  const [pending, startTransition] = useTransition();

  if (status === "checked_in") {
    return (
      <button
        type="button"
        disabled={pending}
        onClick={() => startTransition(() => clockOutAction(shiftId))}
        className="rounded-md bg-red-600 px-3 py-1.5 text-xs font-medium text-white disabled:opacity-50"
      >
        {pending ? "…" : "Clock out"}
      </button>
    );
  }

  if (status === "checked_out" || status === "completed") {
    return <span className="text-xs text-gray-400">Done</span>;
  }

  return (
    <button
      type="button"
      disabled={pending}
      onClick={() => startTransition(() => clockInAction(shiftId))}
      className="rounded-md bg-green-700 px-3 py-1.5 text-xs font-medium text-white disabled:opacity-50"
    >
      {pending ? "…" : "Clock in"}
    </button>
  );
}
