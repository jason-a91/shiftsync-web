"use client";

import { useTransition } from "react";
import { TextAreaField } from "@/components/ui/FormField";
import { replyToThreadAction } from "../actions";

export default function ReplyForm({
  threadId,
  recipientProfileId,
  subject,
}: {
  threadId: string;
  recipientProfileId: string;
  subject: string;
}) {
  const [pending, startTransition] = useTransition();

  return (
    <form
      action={(formData) => {
        startTransition(async () => {
          await replyToThreadAction(threadId, recipientProfileId, subject, formData);
        });
      }}
      className="mt-4 space-y-2"
    >
      <TextAreaField label="Reply" name="content" />
      <button
        type="submit"
        disabled={pending}
        className="rounded-md bg-gray-900 px-3 py-1.5 text-sm font-medium text-white disabled:opacity-50"
      >
        {pending ? "Sending…" : "Reply"}
      </button>
    </form>
  );
}
