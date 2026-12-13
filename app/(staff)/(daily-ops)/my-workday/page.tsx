import Link from "next/link";
import Badge from "@/components/ui/Badge";
import { getStaffMemberByProfileId } from "@/lib/data/staff";
import { listShiftsForSupportWorker } from "@/lib/data/shifts";
import { listAcknowledgements, listInstructions } from "@/lib/data/care-instructions";
import { listSupportSessionsForShiftIds } from "@/lib/data/support-sessions";
import { requireCurrentProfile } from "@/lib/current-profile";
import ClockButton from "../ClockButton";
import ShiftNoteForm from "./ShiftNoteForm";

type Tab = "today" | "week" | "notes";

const TABS: { key: Tab; label: string }[] = [
  { key: "today", label: "Today" },
  { key: "week", label: "This week" },
  { key: "notes", label: "Notes due" },
];

// Rotating colour bands for shift cards, echoing the topic cards on Compliance Registers.
const BANDS = [
  "from-sky-500 to-blue-600",
  "from-rose-500 to-orange-500",
  "from-emerald-500 to-teal-600",
  "from-violet-500 to-fuchsia-600",
];

function todayIso() {
  return new Date().toISOString().slice(0, 10);
}

function addDays(iso: string, days: number) {
  const d = new Date(`${iso}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

function formatDate(iso: string) {
  return new Date(`${iso}T00:00:00Z`).toLocaleDateString("en-AU", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  });
}

function formatShortDate(iso: string) {
  return new Date(`${iso}T00:00:00Z`).toLocaleDateString("en-AU", {
    weekday: "short",
    day: "numeric",
    month: "short",
    timeZone: "UTC",
  });
}

function trimTime(t: string) {
  return t.slice(0, 5);
}

function StatCard({ label, value }: { label: string; value: string | number }) {
  return (
    <div className="rounded-xl border bg-white p-4 shadow-sm">
      <div className="text-xs leading-snug text-gray-500">{label}</div>
      <div className="mt-2 text-2xl font-bold text-gray-900">{value}</div>
    </div>
  );
}

export default async function MyWorkdayPage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  const { tab: rawTab } = await searchParams;
  const tab: Tab = rawTab === "week" || rawTab === "notes" ? rawTab : "today";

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

  // Published care instructions this worker hasn't acknowledged (current version), by participant.
  const instructions = await listInstructions(supabase);
  const acks = await listAcknowledgements(
    supabase,
    instructions.map((i) => i.id)
  );
  const acked = new Set(acks.filter((a) => a.profile_id === profile.id).map((a) => `${a.instruction_id}:${a.version}`));
  const unreadByParticipant = new Map<string, number>();
  for (const i of instructions) {
    if (i.status === "published" && !acked.has(`${i.id}:${i.version}`)) {
      unreadByParticipant.set(i.participant_id, (unreadByParticipant.get(i.participant_id) ?? 0) + 1);
    }
  }

  const todayShifts = shifts.filter((s) => s.shift_date === today);
  // A note is only "due" once the shift has started (today or earlier), not for future shifts.
  const notesDue = shifts.filter((s) => s.shift_date <= today && !sessionByShiftId.has(s.id));
  const nextShift = shifts.find((s) => s.shift_date > today) ?? null;

  const visible = tab === "today" ? todayShifts : tab === "notes" ? notesDue : shifts;

  const subtitle = [
    formatDate(today),
    `${shifts.length} ${shifts.length === 1 ? "shift" : "shifts"} this week`,
    `${notesDue.length} ${notesDue.length === 1 ? "note" : "notes"} due`,
  ].join(" · ");

  const emptyMessage =
    tab === "today"
      ? "No shifts scheduled today."
      : tab === "notes"
        ? "All caught up — no shift notes due."
        : "No shifts scheduled this week.";

  return (
    <div className="mx-auto max-w-5xl">
      {/* Hero banner */}
      <section className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-slate-900 via-indigo-900 to-fuchsia-700 px-6 py-8 text-white sm:px-8">
        <div className="pointer-events-none absolute -right-10 -top-16 h-64 w-64 rounded-full bg-white/10" />
        <div className="pointer-events-none absolute -bottom-20 right-24 h-40 w-40 rounded-full bg-white/10" />
        <div className="relative">
          <h1 className="text-3xl font-bold">My workday</h1>
          <p className="mt-2 max-w-xl text-sm text-white/85">{subtitle}</p>
        </div>
      </section>

      <div className="mt-6 grid gap-6 lg:grid-cols-[220px_1fr]">
        {/* Left tab nav */}
        <nav aria-label="My workday sections" className="flex gap-2 overflow-x-auto lg:flex-col">
          {TABS.map(({ key, label }) => {
            const active = key === tab;
            const count = key === "notes" ? notesDue.length : null;
            return (
              <Link
                key={key}
                href={key === "today" ? "?" : `?tab=${key}`}
                aria-current={active ? "page" : undefined}
                className={`flex shrink-0 items-center justify-between gap-3 rounded-xl px-4 py-2.5 text-sm font-medium ${
                  active ? "bg-gray-900 text-white" : "text-gray-700 hover:bg-gray-100"
                }`}
              >
                {label}
                {count !== null && count > 0 && (
                  <span className="rounded-full bg-amber-100 px-2 py-0.5 text-xs font-semibold text-amber-800">
                    {count}
                  </span>
                )}
              </Link>
            );
          })}
        </nav>

        <div className="min-w-0">
          <h2 className="text-sm font-semibold text-gray-900">Needs your attention</h2>
          <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4">
            <StatCard label="Shifts today" value={todayShifts.length} />
            <StatCard label="Shift notes due" value={notesDue.length} />
            <StatCard label="Shifts this week" value={shifts.length} />
            <StatCard
              label="Next shift"
              value={nextShift ? formatShortDate(nextShift.shift_date) : "—"}
            />
          </div>

          {notesDue.length > 0 && (
            <div className="mt-4 rounded-xl border border-amber-200 bg-amber-50 p-4">
              <div className="text-xs font-semibold text-amber-900">Shifts with notes to write</div>
              <div className="mt-2 flex flex-wrap gap-2">
                {notesDue.map((s) => (
                  <Link
                    key={s.id}
                    href="?tab=notes"
                    className="rounded-full border border-amber-300 bg-white px-3 py-1 text-xs text-amber-900 hover:bg-amber-100"
                  >
                    {s.participants?.name ?? "Unknown participant"} · {formatShortDate(s.shift_date)}
                  </Link>
                ))}
              </div>
            </div>
          )}

          <h2 className="mt-8 text-sm font-semibold text-gray-900">
            {tab === "today" ? "Today's shifts" : tab === "notes" ? "Notes to write" : "Next 7 days"}
          </h2>
          <div className="mt-3 grid gap-4 md:grid-cols-2">
            {visible.map((shift, i) => {
              const isToday = shift.shift_date === today;
              const session = sessionByShiftId.get(shift.id);
              const noteDue = !session && shift.shift_date <= today;

              return (
                <article
                  key={shift.id}
                  className={`overflow-hidden rounded-xl border bg-white shadow-sm ${
                    isToday ? "ring-2 ring-gray-900" : ""
                  }`}
                >
                  <div
                    className={`flex items-center justify-between bg-gradient-to-br ${BANDS[i % BANDS.length]} px-4 py-3 text-white`}
                  >
                    <span className="text-xs font-semibold uppercase tracking-wide">
                      {isToday ? "Today" : formatShortDate(shift.shift_date)}
                    </span>
                    <span className="text-xs font-medium">
                      {trimTime(shift.start_time)}–{trimTime(shift.end_time)}
                    </span>
                  </div>
                  <div className="p-4">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <h3 className="truncate font-semibold text-gray-900">
                          {shift.participants?.name ?? "Unknown participant"}
                        </h3>
                        <p className="mt-0.5 text-sm text-gray-500">
                          {shift.location ?? "No location set"}
                        </p>
                      </div>
                      <Badge tone={session ? "green" : noteDue ? "amber" : "gray"}>
                        {session ? "Note saved" : noteDue ? "Note due" : "Upcoming"}
                      </Badge>
                    </div>
                    {(unreadByParticipant.get(shift.participant_id) ?? 0) > 0 && (
                      <Link
                        href="/care-instructions"
                        className="mt-3 block rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs font-medium text-amber-900 hover:bg-amber-100"
                      >
                        Care instructions to read before this shift →
                      </Link>
                    )}
                    <div className="mt-4 flex items-center gap-2">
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
                      {isToday && <ClockButton shiftId={shift.id} status={shift.status} />}
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
          {visible.length === 0 && (
            <p className="mt-3 rounded-xl border border-dashed p-8 text-center text-sm text-gray-400">
              {emptyMessage}
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
