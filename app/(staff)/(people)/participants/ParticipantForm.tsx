"use client";

import { useTransition } from "react";
import Modal from "@/components/ui/Modal";
import { TextAreaField, TextField } from "@/components/ui/FormField";
import { createParticipantAction } from "./actions";

export default function ParticipantForm() {
  const [pending, startTransition] = useTransition();

  return (
    <Modal
      title="Add participant"
      trigger={
        <button
          type="button"
          className="rounded-md bg-gray-900 px-3 py-1.5 text-sm font-medium text-white"
        >
          Add participant
        </button>
      }
    >
      {(close) => (
        <form
          action={(formData) => {
            startTransition(async () => {
              await createParticipantAction(formData);
              close();
            });
          }}
          className="space-y-3"
        >
          <TextField label="Name" name="name" required />
          <TextField label="NDIS number" name="ndis_number" required />
          <div className="grid grid-cols-2 gap-3">
            <TextField label="Date of birth" name="date_of_birth" type="date" />
            <TextField label="Phone" name="phone" />
          </div>
          <TextField label="Email" name="email" type="email" />
          <TextField label="Address" name="address" />
          <div className="grid grid-cols-2 gap-3">
            <TextField label="Emergency contact name" name="emergency_contact_name" />
            <TextField label="Emergency contact phone" name="emergency_contact_phone" />
          </div>
          <TextField label="NDIS services (comma-separated)" name="ndis_services" />
          <TextAreaField label="Support goals" name="support_goals" />
          <TextField label="Primary diagnosis" name="primary_diagnosis" />

          <button
            type="submit"
            disabled={pending}
            className="w-full rounded-md bg-gray-900 px-3 py-2 text-sm font-medium text-white disabled:opacity-50"
          >
            {pending ? "Saving…" : "Add participant"}
          </button>
        </form>
      )}
    </Modal>
  );
}
