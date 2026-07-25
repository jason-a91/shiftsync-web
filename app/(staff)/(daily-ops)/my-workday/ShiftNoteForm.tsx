"use client";

import { useTransition } from "react";
import Modal from "@/components/ui/Modal";
import { TextAreaField, SelectField } from "@/components/ui/FormField";
import { saveShiftNoteAction } from "./actions";

const MOOD_OPTIONS = [
  { value: "positive", label: "Positive" },
  { value: "neutral", label: "Neutral" },
  { value: "negative", label: "Negative" },
  { value: "anxious", label: "Anxious" },
  { value: "excited", label: "Excited" },
];

export default function ShiftNoteForm({
  shiftId,
  participantId,
  supportWorkerId,
  scheduledStart,
  hasNote,
  initial,
}: {
  shiftId: string;
  participantId: string;
  supportWorkerId: string;
  scheduledStart: string;
  hasNote: boolean;
  initial?: {
    support_provided: string | null;
    goals_addressed: string | null;
    progress_notes: string | null;
  };
}) {
  const [pending, startTransition] = useTransition();

  return (
    <Modal
      title={hasNote ? "Edit shift note" : "Add shift note"}
      trigger={
        <button
          type="button"
          className="rounded-md border px-3 py-1.5 text-xs font-medium hover:bg-gray-50"
        >
          {hasNote ? "Edit note" : "Add note"}
        </button>
      }
    >
      {(close) => (
        <form
          action={(formData) => {
            startTransition(async () => {
              await saveShiftNoteAction(shiftId, participantId, supportWorkerId, scheduledStart, formData);
              close();
            });
          }}
          className="space-y-3"
        >
          <TextAreaField
            label="Support provided"
            name="support_provided"
            defaultValue={initial?.support_provided ?? ""}
          />
          <TextAreaField
            label="Goals addressed"
            name="goals_addressed"
            defaultValue={initial?.goals_addressed ?? ""}
          />
          <TextAreaField
            label="Progress notes"
            name="progress_notes"
            defaultValue={initial?.progress_notes ?? ""}
          />
          <SelectField label="Participant mood" name="participant_mood" options={MOOD_OPTIONS} />

          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" name="medication_administered" className="h-4 w-4" />
            Medication administered
          </label>
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" name="incidents_reported" className="h-4 w-4" />
            Incident occurred during this shift
          </label>

          <button
            type="submit"
            disabled={pending}
            className="w-full rounded-md bg-gray-900 px-3 py-2 text-sm font-medium text-white disabled:opacity-50"
          >
            {pending ? "Saving…" : "Save note"}
          </button>
        </form>
      )}
    </Modal>
  );
}
