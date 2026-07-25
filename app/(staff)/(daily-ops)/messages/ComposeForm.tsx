"use client";

import { useTransition } from "react";
import Modal from "@/components/ui/Modal";
import { SelectField, TextAreaField, TextField } from "@/components/ui/FormField";
import { sendMessageAction } from "./actions";

export default function ComposeForm({
  recipients,
}: {
  recipients: Array<{ id: string; label: string }>;
}) {
  const [pending, startTransition] = useTransition();

  return (
    <Modal
      title="New message"
      trigger={
        <button
          type="button"
          className="rounded-md bg-gray-900 px-3 py-1.5 text-sm font-medium text-white"
        >
          Compose
        </button>
      }
    >
      {(close) => (
        <form
          action={(formData) => {
            startTransition(async () => {
              await sendMessageAction(formData);
              close();
            });
          }}
          className="space-y-3"
        >
          <SelectField
            label="To"
            name="recipient_profile_id"
            required
            options={recipients.map((r) => ({ value: r.id, label: r.label }))}
          />
          <TextField label="Subject" name="subject" required />
          <TextAreaField label="Message" name="content" />

          <button
            type="submit"
            disabled={pending}
            className="w-full rounded-md bg-gray-900 px-3 py-2 text-sm font-medium text-white disabled:opacity-50"
          >
            {pending ? "Sending…" : "Send"}
          </button>
        </form>
      )}
    </Modal>
  );
}
