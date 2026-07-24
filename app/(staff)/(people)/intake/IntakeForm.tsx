"use client";

import { useTransition } from "react";
import Modal from "@/components/ui/Modal";
import { TextAreaField, TextField } from "@/components/ui/FormField";
import { createIntakeAction } from "./actions";

export default function IntakeForm() {
  const [pending, startTransition] = useTransition();

  return (
    <Modal
      title="New enquiry"
      trigger={
        <button
          type="button"
          className="rounded-md bg-gray-900 px-3 py-1.5 text-sm font-medium text-white"
        >
          New enquiry
        </button>
      }
    >
      {(close) => (
        <form
          action={(formData) => {
            startTransition(async () => {
              await createIntakeAction(formData);
              close();
            });
          }}
          className="space-y-3"
        >
          <TextField label="Name" name="name" required />
          <div className="grid grid-cols-2 gap-3">
            <TextField label="NDIS number" name="ndis_number" />
            <TextField label="Date of birth" name="date_of_birth" type="date" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <TextField label="Phone" name="phone" />
            <TextField label="Email" name="email" type="email" />
          </div>
          <TextField label="Referral source" name="referral_source" />
          <TextField label="Enquiry date" name="enquiry_date" type="date" />
          <TextField label="Primary diagnosis" name="primary_diagnosis" />
          <TextAreaField label="Support goals" name="support_goals" />

          <button
            type="submit"
            disabled={pending}
            className="w-full rounded-md bg-gray-900 px-3 py-2 text-sm font-medium text-white disabled:opacity-50"
          >
            {pending ? "Saving…" : "Create enquiry"}
          </button>
        </form>
      )}
    </Modal>
  );
}
