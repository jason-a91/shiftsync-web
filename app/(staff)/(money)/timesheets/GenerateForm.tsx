"use client";

import { useState, useTransition } from "react";
import Modal from "@/components/ui/Modal";
import { TextField } from "@/components/ui/FormField";
import { generateTimesheetsAction } from "./actions";

export default function GenerateForm() {
  const [pending, startTransition] = useTransition();
  const [result, setResult] = useState<string | null>(null);

  return (
    <Modal
      title="Generate timesheets"
      trigger={
        <button
          type="button"
          className="rounded-md bg-gray-900 px-3 py-1.5 text-sm font-medium text-white"
        >
          Generate timesheets
        </button>
      }
    >
      {() => (
        <form
          action={(formData) => {
            startTransition(async () => {
              const res = await generateTimesheetsAction(formData);
              setResult(`${res.timesheetsCreated} timesheet(s) created.`);
            });
          }}
          className="space-y-3"
        >
          <p className="text-xs text-gray-500">
            Rolls up billing-approved shifts in this date range into one timesheet per worker.
          </p>
          <div className="grid grid-cols-2 gap-3">
            <TextField label="Period start" name="period_start" type="date" required />
            <TextField label="Period end" name="period_end" type="date" required />
          </div>

          <button
            type="submit"
            disabled={pending}
            className="w-full rounded-md bg-gray-900 px-3 py-2 text-sm font-medium text-white disabled:opacity-50"
          >
            {pending ? "Generating…" : "Generate"}
          </button>
          {result && <p className="text-sm text-green-700">{result}</p>}
        </form>
      )}
    </Modal>
  );
}
