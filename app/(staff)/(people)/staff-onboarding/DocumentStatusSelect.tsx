"use client";

import { useTransition } from "react";
import type { OnboardingDocStatus } from "@/lib/data/types";
import { updateDocumentStatusAction } from "./actions";

const STATUS_OPTIONS: OnboardingDocStatus[] = [
  "pending",
  "uploaded",
  "sent",
  "signed",
  "complete",
  "not_required",
  "expired",
];

export default function DocumentStatusSelect({
  onboardingId,
  documentId,
  status,
}: {
  onboardingId: string;
  documentId: string;
  status: OnboardingDocStatus;
}) {
  const [pending, startTransition] = useTransition();

  return (
    <select
      value={status}
      disabled={pending}
      onChange={(e) =>
        startTransition(() =>
          updateDocumentStatusAction(onboardingId, documentId, e.target.value as OnboardingDocStatus)
        )
      }
      className="rounded-md border bg-white px-2 py-1 text-xs"
    >
      {STATUS_OPTIONS.map((opt) => (
        <option key={opt} value={opt}>
          {opt.replace(/_/g, " ")}
        </option>
      ))}
    </select>
  );
}
