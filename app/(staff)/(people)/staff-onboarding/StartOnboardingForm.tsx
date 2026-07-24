"use client";

import { useTransition } from "react";
import Modal from "@/components/ui/Modal";
import { SelectField, TextField } from "@/components/ui/FormField";
import { startOnboardingAction } from "./actions";

export default function StartOnboardingForm({
  eligibleWorkers,
}: {
  eligibleWorkers: Array<{ id: string; name: string }>;
}) {
  const [pending, startTransition] = useTransition();

  return (
    <Modal
      title="Start onboarding"
      trigger={
        <button
          type="button"
          className="rounded-md bg-gray-900 px-3 py-1.5 text-sm font-medium text-white"
        >
          Start onboarding
        </button>
      }
    >
      {(close) => (
        <form
          action={(formData) => {
            startTransition(async () => {
              await startOnboardingAction(formData);
              close();
            });
          }}
          className="space-y-3"
        >
          <SelectField
            label="Staff member"
            name="support_worker_id"
            required
            options={eligibleWorkers.map((w) => ({ value: w.id, label: w.name }))}
          />
          <TextField label="Role title" name="role_title" />
          <TextField label="Start date" name="start_date" type="date" />

          <button
            type="submit"
            disabled={pending || eligibleWorkers.length === 0}
            className="w-full rounded-md bg-gray-900 px-3 py-2 text-sm font-medium text-white disabled:opacity-50"
          >
            {pending ? "Starting…" : "Start onboarding"}
          </button>
          {eligibleWorkers.length === 0 && (
            <p className="text-xs text-gray-500">
              Every staff member already has an onboarding record.
            </p>
          )}
        </form>
      )}
    </Modal>
  );
}
