import Link from "next/link";
import Badge from "@/components/ui/Badge";
import { getStaffMemberByProfileId } from "@/lib/data/staff";
import { listShiftsForDate, listShiftsForSupportWorker } from "@/lib/data/shifts";
import { requireCurrentProfile } from "@/lib/current-profile";
import ClockButton from "../ClockButton";

function todayIso() {
  return new Date().toISOString().slice(0, 10);
}

function StatCard({ label, value }: { label: string; value: number | string }) {
  return (
    <div className="rounded-lg border p-4">
      <div className="text-2xl font-semibold">{value}</div>
      <div className="text-xs text-gray-500">{label}</div>
    </div>
  );
}

async function AdminDashboard() {
  const { supabase } = await requireCurrentProfile();
  const today = todayIso();

  const [participantsRes, tasksRes, todaysShifts] = await Promise.all([
    supabase.from("participants").select("id", { count: "exact", head: true }).eq("is_active", true),
    supabase
      .from("tasks")
      .select("id", { count: "exact", head: true })
      .in("status", ["pending", "in_progress"]),
    listShiftsForDate(supabase, today),
  ]);

  const onShiftNow = todaysShifts.filter((s) => s.status === "checked_in").length;

  return (
    <div>
      <h1 className="text-2xl font-semibold">Dashboard</h1>
      <div className="mt-4 grid grid-cols-2 gap-4 sm:grid-cols-4">
        <StatCard label="Active participants" value={participantsRes.count ?? 0} />
        <StatCard label="Shifts today" value={todaysShifts.length} />
        <StatCard label="On shift now" value={onShiftNow} />
        <StatCard label="Tasks pending" value={tasksRes.count ?? 0} />
      </div>

      <div className="mt-8">
        <h2 className="mb-3 text-sm font-semibold text-gray-700">Today&apos;s shifts</h2>
        <div className="space-y-2">
          {todaysShifts.map((shift) => (
            <div key={shift.id} className="flex items-center justify-between rounded-lg border p-3 text-sm">
              <div>
                <span className="font-medium">{shift.participants?.name ?? "Unknown participant"}</span>
                <span className="mx-2 text-gray-400">·</span>
                <span className="text-gray-600">{shift.support_workers?.name ?? "Unassigned"}</span>
                <span className="mx-2 text-gray-400">·</span>
                <span className="text-gray-500">
                  {shift.start_time}–{shift.end_time}
                </span>
              </div>
              <Badge tone={shift.status === "checked_in" ? "green" : "gray"}>
                {shift.status.replace(/_/g, " ")}
              </Badge>
            </div>
          ))}
          {todaysShifts.length === 0 && <p className="text-sm text-gray-400">No shifts scheduled today.</p>}
        </div>
      </div>
    </div>
  );
}

async function StaffDashboard({ profileId, fullName }: { profileId: string; fullName: string | null }) {
  const { supabase } = await requireCurrentProfile();
  const worker = await getStaffMemberByProfileId(supabase, profileId);
  const today = todayIso();

  const todaysShifts = worker
    ? await listShiftsForSupportWorker(supabase, worker.id, { from: today, to: today })
    : [];

  return (
    <div>
      <h1 className="text-2xl font-semibold">Hi {fullName ?? "there"}</h1>
      <p className="mt-1 text-sm text-gray-500">Here&apos;s your day.</p>

      <div className="mt-6 space-y-2">
        {todaysShifts.map((shift) => (
          <div key={shift.id} className="flex items-center justify-between rounded-lg border p-4">
            <div>
              <div className="font-medium">{shift.participants?.name ?? "Unknown participant"}</div>
              <div className="text-sm text-gray-500">
                {shift.start_time}–{shift.end_time} · {shift.location ?? "No location set"}
              </div>
            </div>
            <ClockButton shiftId={shift.id} status={shift.status} />
          </div>
        ))}
        {todaysShifts.length === 0 && (
          <p className="rounded-lg border border-dashed p-6 text-center text-sm text-gray-400">
            No shifts scheduled today.
          </p>
        )}
      </div>

      <div className="mt-8 grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Link href="/my-workday" className="rounded-lg border p-4 text-center text-sm font-medium hover:bg-gray-50">
          My Workday
        </Link>
        <Link href="/tasks" className="rounded-lg border p-4 text-center text-sm font-medium hover:bg-gray-50">
          Tasks
        </Link>
        <Link href="/messages" className="rounded-lg border p-4 text-center text-sm font-medium hover:bg-gray-50">
          Messages
        </Link>
        <Link href="/participants" className="rounded-lg border p-4 text-center text-sm font-medium hover:bg-gray-50">
          Participants
        </Link>
      </div>
    </div>
  );
}

export default async function DashboardPage() {
  const { profile } = await requireCurrentProfile();

  if (profile.role === "admin" || profile.role === "super_admin" || profile.role === "coordinator") {
    return <AdminDashboard />;
  }

  return <StaffDashboard profileId={profile.id} fullName={profile.full_name} />;
}
