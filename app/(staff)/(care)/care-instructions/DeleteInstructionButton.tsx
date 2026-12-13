"use client";

import { useTransition } from "react";
import { deleteInstructionAction } from "./actions";

export default function DeleteInstructionButton({ id, title }: { id: string; title: string }) {
  const [pending, startTransition] = useTransition();
  return (
    <button
      type="button"
      disabled={pending}
      onClick={() => {
        if (window.confirm(`Delete "${title}"? Acknowledgements are deleted too, and this can't be undone.`)) {
          startTransition(() => deleteInstructionAction(id));
        }
      }}
      className="rounded-md border border-red-200 px-3 py-1.5 text-xs font-medium text-red-700 hover:bg-red-50 disabled:opacity-50"
    >
      {pending ? "…" : "Delete"}
    </button>
  );
}
