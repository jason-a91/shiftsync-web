"use client";

import { useTransition } from "react";
import Modal from "@/components/ui/Modal";
import { SelectField, TextField } from "@/components/ui/FormField";
import { inviteUserAction } from "./actions";

const ROLE_OPTIONS = [
  { value: "admin", label: "Admin" },
  { value: "coordinator", label: "Coordinator" },
  { value: "staff", label: "Staff" },
  { value: "participant", label: "Participant" },
];

export default function InviteUserForm() {
  const [pending, startTransition] = useTransition();

  return (
    <Modal
      title="Invite a teammate"
      trigger={
        <button
          type="button"
          className="rounded-md bg-gray-900 px-3 py-1.5 text-sm font-medium text-white"
        >
          Invite user
        </button>
      }
    >
      {(close) => (
        <form
          action={(formData) => {
            startTransition(async () => {
              await inviteUserAction(formData);
              close();
            });
          }}
          className="space-y-3"
        >
          <TextField label="Email" name="email" type="email" required />
          <SelectField label="Role" name="role" options={ROLE_OPTIONS} defaultValue="staff" required />

          <button
            type="submit"
            disabled={pending}
            className="w-full rounded-md bg-gray-900 px-3 py-2 text-sm font-medium text-white disabled:opacity-50"
          >
            {pending ? "Sending invite…" : "Send invite"}
          </button>
        </form>
      )}
    </Modal>
  );
}
