"use client";

import { useTransition } from "react";
import Modal from "@/components/ui/Modal";
import { TextField } from "@/components/ui/FormField";
import { inviteStaffMemberAction } from "./actions";

export default function StaffForm() {
  const [pending, startTransition] = useTransition();

  return (
    <Modal
      title="Add staff member"
      trigger={
        <button
          type="button"
          className="rounded-md bg-gray-900 px-3 py-1.5 text-sm font-medium text-white"
        >
          Add staff
        </button>
      }
    >
      {(close) => (
        <form
          action={(formData) => {
            startTransition(async () => {
              await inviteStaffMemberAction(formData);
              close();
            });
          }}
          className="space-y-3"
        >
          <p className="text-xs text-gray-500">
            This sends an invite email (via Supabase Auth) and creates their staff record.
          </p>
          <TextField label="Name" name="name" required />
          <TextField label="Email" name="email" type="email" required />
          <div className="grid grid-cols-2 gap-3">
            <TextField label="Role title" name="role_title" />
            <TextField label="Phone" name="phone" />
          </div>
          <TextField label="Employment start date" name="employment_start_date" type="date" />
          <TextField label="NDIS Worker Screening number" name="ndis_worker_screening" required />

          <button
            type="submit"
            disabled={pending}
            className="w-full rounded-md bg-gray-900 px-3 py-2 text-sm font-medium text-white disabled:opacity-50"
          >
            {pending ? "Sending invite…" : "Invite staff member"}
          </button>
        </form>
      )}
    </Modal>
  );
}
