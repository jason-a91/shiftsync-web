"use client";

import { useTransition } from "react";
import { advanceIntakeStatusAction } from "./actions";

const NEXT_LABEL: Record<string, string> = {
  enquiry: "Move to assessment",
  assessment: "Approve",
  approved: "Start onboarding",
  onboarding: "Activate → create participant",
};

export default function AdvanceButton({ id, status }: { id: string; status: string }) {
  const [pending, startTransition] = useTransition();
  const label = NEXT_LABEL[status];
  if (!label) return null;

  return (
    <button
      type="button"
      disabled={pending}
      onClick={() => startTransition(() => advanceIntakeStatusAction(id))}
      className="rounded-md border px-3 py-1.5 text-xs font-medium hover:bg-gray-50 disabled:opacity-50"
    >
      {pending ? "Updating…" : label}
    </button>
  );
}
