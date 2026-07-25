import Badge from "@/components/ui/Badge";
import { getStaffMemberByProfileId } from "@/lib/data/staff";
import { listShiftsForSupportWorker } from "@/lib/data/shifts";
import { listSupportSessionsForShiftIds } from "@/lib/data/support-sessions";
import { requireCurrentProfile } from "@/lib/current-profile";
import ClockButton from "../ClockButton";
import ShiftNoteForm from "./ShiftNoteForm";

function todayIso() {
  return new Date().toISOString().slice(0, 10);
}

function addDays(iso: string, days: number) {
  const d = new Date(`${iso}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

export default async function MyWorkdayPage() {
  const { supabase, profile } = await requireCurrentProfile();
  const worker = await getStaffMemberByProfileId(supabase, profile.id);

  if (!worker) {
    return (
      <p className="text-sm text-gray-500">
        No staff record is linked to your account yet — ask an admin to check your profile.
      </p>
    );
  }

  const today = todayIso();
  const shifts = await listShiftsForSupportWorker(supabase, worker.id, {
    from: today,
    to: addDays(today, 6),
  });
  const sessions = await listSupportSessionsForShiftIds(
    supabase,
    shifts.map((s) => s.id)
  );
  const sessionByShiftId = new Map(sessions.map((s) => [s.shift_assignment_id, s]));

  return (
    <div className="max-w-2xl">
      <h1 className="text-2xl font-semibold">My Workday</h1>
      <p className="mt-1 text-sm text-gray-500">Next 7 days</p>

      <div className="mt-6 space-y-3">
        {shifts.map((shift) => {
          const isToday = shift.shift_date === today;
          const session = sessionByShiftId.get(shift.id);

          return (
            <div key={shift.id} className={`rounded-lg border p-4 ${isToday ? "border-gray-900" : ""}`}>
              <div className="flex items-start justify-between">
                <div>
                  <div className="font-medium">{shift.participants?.name ?? "Unknown participant"}</div>
                  <div className="text-sm text-gray-500">
                    {shift.shift_date} · {shift.start_time}–{shift.end_time}
                  </div>
                  {shift.location && <div className="text-sm text-gray-500">{shift.location}</div>}
                </div>
                <div className="flex items-center gap-2">
                  <Badge tone={session ? "green" : "gray"}>{session ? "Note saved" : "Note due"}</Badge>
                  {isToday && <ClockButton shiftId={shift.id} status={shift.status} />}
                </div>
              </div>
              <div className="mt-3">
                <ShiftNoteForm
                  shiftId={shift.id}
                  participantId={shift.participant_id}
                  supportWorkerId={worker.id}
                  scheduledStart={`${shift.shift_date}T${shift.start_time}`}
                  hasNote={Boolean(session)}
                  initial={
                    session
                      ? {
                          support_provided: session.support_provided,
                          goals_addressed: session.goals_addressed,
                          progress_notes: session.progress_notes,
                        }
                      : undefined
                  }
                />
              </div>
            </div>
          );
        })}
        {shifts.length === 0 && (
          <p className="rounded-lg border border-dashed p-8 text-center text-gray-400">
            No shifts scheduled this week.
          </p>
        )}
      </div>
    </div>
  );
}
