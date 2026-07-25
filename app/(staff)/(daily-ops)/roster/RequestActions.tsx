"use client";

import { useTransition } from "react";
import { respondToCoverAction, respondToSwapAction } from "./actions";

export default function RequestActions({ id, kind }: { id: string; kind: "swap" | "cover" }) {
  const [pending, startTransition] = useTransition();
  const respond = kind === "swap" ? respondToSwapAction : respondToCoverAction;

  return (
    <div className="flex gap-2">
      <button
        type="button"
        disabled={pending}
        onClick={() => startTransition(() => respond(id, "accepted"))}
        className="rounded-md bg-green-700 px-2 py-1 text-xs font-medium text-white disabled:opacity-50"
      >
        Accept
      </button>
      <button
        type="button"
        disabled={pending}
        onClick={() => startTransition(() => respond(id, "declined"))}
        className="rounded-md border px-2 py-1 text-xs font-medium hover:bg-gray-50 disabled:opacity-50"
      >
        Decline
      </button>
    </div>
  );
}
