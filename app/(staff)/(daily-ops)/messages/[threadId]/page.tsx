import { notFound } from "next/navigation";
import { listThread, markMessageRead } from "@/lib/data/messages";
import { requireCurrentProfile } from "@/lib/current-profile";
import ReplyForm from "./ReplyForm";

export default async function ThreadPage({ params }: { params: Promise<{ threadId: string }> }) {
  const { threadId } = await params;
  const { supabase, profile } = await requireCurrentProfile();
  const thread = await listThread(supabase, threadId);
  if (thread.length === 0) notFound();

  const unreadForMe = thread.filter((m) => m.recipient_profile_id === profile.id && !m.is_read);
  await Promise.all(unreadForMe.map((m) => markMessageRead(supabase, m.id)));

  const lastMessage = thread[thread.length - 1];
  const otherParty =
    lastMessage.sender_profile_id === profile.id ? lastMessage.recipient : lastMessage.sender;

  return (
    <div className="max-w-2xl">
      <h1 className="mb-6 text-2xl font-semibold">{lastMessage.subject}</h1>

      <div className="space-y-4">
        {thread.map((message) => {
          const isMine = message.sender_profile_id === profile.id;
          return (
            <div key={message.id} className={`rounded-lg border p-4 ${isMine ? "bg-gray-50" : ""}`}>
              <div className="mb-1 flex items-center justify-between text-xs text-gray-500">
                <span className="font-medium text-gray-700">
                  {message.sender?.full_name ?? message.sender?.email}
                </span>
                <span>{new Date(message.created_at).toLocaleString()}</span>
              </div>
              <p className="text-sm">{message.content}</p>
            </div>
          );
        })}
      </div>

      {otherParty && (
        <ReplyForm
          threadId={threadId}
          recipientProfileId={otherParty.id}
          subject={lastMessage.subject}
        />
      )}
    </div>
  );
}
