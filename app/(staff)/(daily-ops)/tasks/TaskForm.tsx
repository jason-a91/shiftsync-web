"use client";

import { useTransition } from "react";
import Modal from "@/components/ui/Modal";
import { SelectField, TextAreaField, TextField } from "@/components/ui/FormField";
import { createTaskAction } from "./actions";

const PRIORITY_OPTIONS = [
  { value: "low", label: "Low" },
  { value: "medium", label: "Medium" },
  { value: "high", label: "High" },
  { value: "urgent", label: "Urgent" },
];

export default function TaskForm({
  staff,
  participants,
}: {
  staff: Array<{ id: string; name: string }>;
  participants: Array<{ id: string; name: string }>;
}) {
  const [pending, startTransition] = useTransition();

  return (
    <Modal
      title="New task"
      trigger={
        <button
          type="button"
          className="rounded-md bg-gray-900 px-3 py-1.5 text-sm font-medium text-white"
        >
          New task
        </button>
      }
    >
      {(close) => (
        <form
          action={(formData) => {
            startTransition(async () => {
              await createTaskAction(formData);
              close();
            });
          }}
          className="space-y-3"
        >
          <TextField label="Title" name="title" required />
          <TextAreaField label="Description" name="description" />
          <SelectField
            label="Assign to"
            name="assigned_to_support_worker_id"
            required
            options={staff.map((s) => ({ value: s.id, label: s.name }))}
          />
          <SelectField
            label="Related participant (optional)"
            name="participant_id"
            options={participants.map((p) => ({ value: p.id, label: p.name }))}
          />
          <div className="grid grid-cols-2 gap-3">
            <TextField label="Due date" name="due_date" type="date" />
            <SelectField label="Priority" name="priority" options={PRIORITY_OPTIONS} defaultValue="medium" />
          </div>
          <TextAreaField label="Subtasks (one per line)" name="subtasks" />

          <button
            type="submit"
            disabled={pending}
            className="w-full rounded-md bg-gray-900 px-3 py-2 text-sm font-medium text-white disabled:opacity-50"
          >
            {pending ? "Creating…" : "Create task"}
          </button>
        </form>
      )}
    </Modal>
  );
}
