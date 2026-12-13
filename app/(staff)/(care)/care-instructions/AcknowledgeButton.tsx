"use client";

import { useState, useTransition } from "react";
import { acknowledgeInstructionAction } from "./actions";

export default function AcknowledgeButton({ instructionId, version }: { instructionId: string; version: number }) {
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  return (
    <div>
      <button
        type="button"
        disabled={pending}
        onClick={() => {
          setError(null);
          startTransition(async () => {
            try {
              await acknowledgeInstructionAction(instructionId, version);
            } catch (e) {
              setError(e instanceof Error ? e.message : "Could not save your acknowledgement.");
            }
          });
        }}
        className="rounded-md bg-gray-900 px-3 py-1.5 text-xs font-medium text-white disabled:opacity-50"
      >
        {pending ? "Saving…" : "I have read this"}
      </button>
      {error && <p className="mt-1 text-xs text-red-600">{error}</p>}
    </div>
  );
}
