"use client";

import { useState, useTransition } from "react";
import Modal from "@/components/ui/Modal";
import { SelectField, TextField } from "@/components/ui/FormField";
import type { CareInstruction } from "@/lib/data/types";
import { saveInstructionAction } from "./actions";

const AUDIENCE_OPTIONS = [
  { value: "all", label: "Support workers & therapy assistants" },
  { value: "support_worker", label: "Support workers" },
  { value: "therapy_assistant", label: "Therapy assistants" },
];

export default function InstructionForm({
  participants,
  instruction,
  trigger,
}: {
  participants: { id: string; name: string }[];
  instruction?: CareInstruction;
  trigger: React.ReactNode;
}) {
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const editing = Boolean(instruction);

  return (
    <Modal title={editing ? "Edit instructions" : "New instructions"} trigger={trigger}>
      {(close) => (
        <form
          action={(formData) => {
            setError(null);
            startTransition(async () => {
              try {
                await saveInstructionAction(instruction?.id ?? null, formData);
                close();
              } catch (e) {
                setError(e instanceof Error ? e.message : "Could not save.");
              }
            });
          }}
          className="space-y-3"
        >
          {instruction ? (
            <input type="hidden" name="participant_id" value={instruction.participant_id} />
          ) : (
            <SelectField
              label="Participant"
              name="participant_id"
              required
              options={participants.map((p) => ({ value: p.id, label: p.name }))}
            />
          )}
          <TextField label="Title" name="title" required defaultValue={instruction?.title} />
          <SelectField
            label="Written for"
            name="audience"
            defaultValue={instruction?.audience ?? "all"}
            options={AUDIENCE_OPTIONS}
          />
          <div>
            <label htmlFor="body" className="block text-sm font-medium text-gray-700">
              Instructions
            </label>
            <textarea
              id="body"
              name="body"
              required
              rows={10}
              defaultValue={instruction?.body}
              placeholder={"Goals for this plan\nRoutine and approach\nWhat to do / what to avoid\nWhen to escalate"}
              className="mt-1 w-full rounded-md border px-3 py-1.5 text-sm"
            />
          </div>
          <TextField label="Review date" name="review_date" type="date" defaultValue={instruction?.review_date ?? ""} />

          {error && <p className="text-sm text-red-600">{error}</p>}
          {instruction?.status === "published" && (
            <p className="text-xs text-gray-500">
              Publishing again creates version {instruction.version + 1}, and allocated staff will need to
              acknowledge it. Saving as draft takes it off their view.
            </p>
          )}

          <div className="flex gap-2">
            <button
              type="submit"
              name="intent"
              value="draft"
              disabled={pending}
              className="flex-1 rounded-md border px-3 py-2 text-sm font-medium disabled:opacity-50"
            >
              Save as draft
            </button>
            <button
              type="submit"
              name="intent"
              value="publish"
              disabled={pending}
              className="flex-1 rounded-md bg-gray-900 px-3 py-2 text-sm font-medium text-white disabled:opacity-50"
            >
              {pending ? "Saving…" : "Publish"}
            </button>
          </div>
        </form>
      )}
    </Modal>
  );
}
