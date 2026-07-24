"use client";

import { useTransition } from "react";
import { approveRosterAction } from "./actions";

export default function ApproveRosterButton({ id }: { id: string }) {
  const [pending, startTransition] = useTransition();

  return (
    <button
      type="button"
      disabled={pending}
      onClick={() => startTransition(() => approveRosterAction(id))}
      className="rounded-md bg-green-700 px-3 py-1.5 text-sm font-medium text-white disabled:opacity-50"
    >
      {pending ? "Approving…" : "Approve for roster"}
    </button>
  );
}
