"use client";

import { useTransition } from "react";
import type { OnboardingChecklistField } from "@/lib/data/types";
import { toggleChecklistItemAction } from "./actions";

export default function ChecklistToggle({
  id,
  field,
  label,
  checked,
}: {
  id: string;
  field: OnboardingChecklistField;
  label: string;
  checked: boolean;
}) {
  const [pending, startTransition] = useTransition();

  return (
    <label className="flex items-center gap-2 text-sm">
      <input
        type="checkbox"
        checked={checked}
        disabled={pending}
        onChange={(e) => startTransition(() => toggleChecklistItemAction(id, field, e.target.checked))}
        className="h-4 w-4"
      />
      {label}
    </label>
  );
}
