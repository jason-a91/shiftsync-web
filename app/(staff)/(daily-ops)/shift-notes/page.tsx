import Badge from "@/components/ui/Badge";
import { listSupportSessions } from "@/lib/data/support-sessions";
import { requireCurrentProfile } from "@/lib/current-profile";
import { can } from "@/lib/rbac/policy";
import ReviewActions from "./ReviewActions";

const APPROVAL_TONE = {
  pending_approval: "amber",
  approved: "green",
  rejected: "red",
  participant_confirmed: "green",
  participant_disputed: "red",
} as const;

export default async function ShiftNotesPage() {
  const { supabase, profile } = await requireCurrentProfile();
  const sessions = await listSupportSessions(supabase);
  const canManage = can(profile.role, "shifts.manage");

  return (
    <div>
      <div className="mb-6">
        <h1 className="text-2xl font-semibold">Shift notes</h1>
        <p className="text-sm text-gray-500">{sessions.length} submitted</p>
      </div>

      <div className="space-y-3">
        {sessions.map((session) => (
          <div key={session.id} className="rounded-lg border p-4">
            <div className="flex items-start justify-between">
              <div>
                <div className="font-medium">{session.participants?.name ?? "Unknown participant"}</div>
                <div className="text-sm text-gray-500">
                  {session.support_workers?.name} · {session.service_date ?? session.scheduled_start.slice(0, 10)}
                </div>
              </div>
              <div className="flex items-center gap-2">
                <Badge tone={APPROVAL_TONE[session.approval_status]}>
                  {session.approval_status.replace(/_/g, " ")}
                </Badge>
                {canManage && session.approval_status === "pending_approval" && (
                  <ReviewActions id={session.id} />
                )}
              </div>
            </div>
            {session.support_provided && (
              <p className="mt-2 text-sm text-gray-700">{session.support_provided}</p>
            )}
            {session.admin_rejection_reason && (
              <p className="mt-2 text-sm text-red-600">Rejected: {session.admin_rejection_reason}</p>
            )}
          </div>
        ))}
        {sessions.length === 0 && (
          <p className="rounded-lg border border-dashed p-8 text-center text-gray-400">
            No shift notes submitted yet.
          </p>
        )}
      </div>
    </div>
  );
}
