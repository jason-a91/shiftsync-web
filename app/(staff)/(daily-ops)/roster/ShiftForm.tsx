"use client";

import { useTransition } from "react";
import Modal from "@/components/ui/Modal";
import { SelectField, TextAreaField, TextField } from "@/components/ui/FormField";
import { createShiftAction } from "./actions";

export default function ShiftForm({
  participants,
  staff,
}: {
  participants: Array<{ id: string; name: string }>;
  staff: Array<{ id: string; name: string }>;
}) {
  const [pending, startTransition] = useTransition();

  return (
    <Modal
      title="Create shift"
      trigger={
        <button
          type="button"
          className="rounded-md bg-gray-900 px-3 py-1.5 text-sm font-medium text-white"
        >
          Create shift
        </button>
      }
    >
      {(close) => (
        <form
          action={(formData) => {
            startTransition(async () => {
              await createShiftAction(formData);
              close();
            });
          }}
          className="space-y-3"
        >
          <SelectField
            label="Participant"
            name="participant_id"
            required
            options={participants.map((p) => ({ value: p.id, label: p.name }))}
          />
          <SelectField
            label="Support worker"
            name="support_worker_id"
            required
            options={staff.map((s) => ({ value: s.id, label: s.name }))}
          />
          <div className="grid grid-cols-3 gap-3">
            <TextField label="Date" name="shift_date" type="date" required />
            <TextField label="Start" name="start_time" type="time" required />
            <TextField label="End" name="end_time" type="time" required />
          </div>
          <TextField label="Support type" name="support_type" required />
          <TextField label="Location" name="location" />
          <TextAreaField label="Notes" name="notes" />

          <button
            type="submit"
            disabled={pending}
            className="w-full rounded-md bg-gray-900 px-3 py-2 text-sm font-medium text-white disabled:opacity-50"
          >
            {pending ? "Creating…" : "Create shift"}
          </button>
        </form>
      )}
    </Modal>
  );
}
