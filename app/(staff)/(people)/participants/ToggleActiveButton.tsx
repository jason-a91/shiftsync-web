"use client";

import { useTransition } from "react";
import { toggleParticipantActiveAction } from "./actions";

export default function ToggleActiveButton({ id, isActive }: { id: string; isActive: boolean }) {
  const [pending, startTransition] = useTransition();

  return (
    <button
      type="button"
      disabled={pending}
      onClick={() => startTransition(() => toggleParticipantActiveAction(id, !isActive))}
      className="rounded-md border px-3 py-1.5 text-sm font-medium hover:bg-gray-50 disabled:opacity-50"
    >
      {pending ? "Updating…" : isActive ? "Mark inactive" : "Mark active"}
    </button>
  );
}
