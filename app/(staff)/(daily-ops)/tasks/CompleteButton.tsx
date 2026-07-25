"use client";

import { useTransition } from "react";
import { updateTaskStatusAction } from "./actions";

export default function CompleteButton({ id, status }: { id: string; status: string }) {
  const [pending, startTransition] = useTransition();

  if (status === "completed") {
    return <span className="text-xs text-green-700">Completed</span>;
  }

  return (
    <button
      type="button"
      disabled={pending}
      onClick={() => startTransition(() => updateTaskStatusAction(id, "completed"))}
      className="rounded-md border px-2 py-1 text-xs font-medium hover:bg-gray-50 disabled:opacity-50"
    >
      {pending ? "…" : "Mark complete"}
    </button>
  );
}
