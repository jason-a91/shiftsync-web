import Link from "next/link";
import { listInbox } from "@/lib/data/messages";
import { listOrgUsers } from "@/lib/data/users";
import { requireCurrentProfile } from "@/lib/current-profile";
import ComposeForm from "./ComposeForm";

export default async function MessagesPage() {
  const { supabase, profile } = await requireCurrentProfile();
  if (!profile.org_id) {
    return <p className="text-sm text-gray-500">No organisation on this profile.</p>;
  }

  const [inbox, users] = await Promise.all([
    listInbox(supabase, profile.id),
    listOrgUsers(supabase, profile.org_id),
  ]);

  const recipients = users
    .filter((u) => u.id !== profile.id)
    .map((u) => ({ id: u.id, label: u.full_name ?? u.email }));

  return (
    <div className="max-w-2xl">
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold">Messages</h1>
          <p className="text-sm text-gray-500">{inbox.filter((m) => !m.is_read).length} unread</p>
        </div>
        <ComposeForm recipients={recipients} />
      </div>

      <div className="divide-y rounded-lg border">
        {inbox.map((message) => (
          <Link
            key={message.id}
            href={`/messages/${message.thread_id}`}
            className={`block p-4 hover:bg-gray-50 ${message.is_read ? "" : "bg-blue-50/50"}`}
          >
            <div className="flex items-center justify-between">
              <span className={`text-sm ${message.is_read ? "font-normal" : "font-semibold"}`}>
                {message.sender?.full_name ?? message.sender?.email ?? "Unknown"}
              </span>
              <span className="text-xs text-gray-400">
                {new Date(message.created_at).toLocaleDateString()}
              </span>
            </div>
            <div className={`text-sm ${message.is_read ? "text-gray-500" : "font-medium"}`}>
              {message.subject}
            </div>
          </Link>
        ))}
        {inbox.length === 0 && <p className="p-8 text-center text-gray-400">No messages yet.</p>}
      </div>
    </div>
  );
}
