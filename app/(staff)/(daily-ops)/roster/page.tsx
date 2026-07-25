import Badge from "@/components/ui/Badge";
import { listParticipants } from "@/lib/data/participants";
import { listCoverRequests, listShifts, listSwapRequests } from "@/lib/data/shifts";
import { listStaff } from "@/lib/data/staff";
import { requireCurrentProfile } from "@/lib/current-profile";
import { can } from "@/lib/rbac/policy";
import RequestActions from "./RequestActions";
import ShiftForm from "./ShiftForm";

function todayIso() {
  return new Date().toISOString().slice(0, 10);
}

function addDays(iso: string, days: number) {
  const d = new Date(`${iso}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

export default async function RosterPage() {
  const { supabase, profile } = await requireCurrentProfile();
  const canManage = can(profile.role, "shifts.manage");
  const today = todayIso();

  const [shifts, swapRequests, coverRequests, participants, staff] = await Promise.all([
    listShifts(supabase, { from: today, to: addDays(today, 13) }),
    listSwapRequests(supabase),
    listCoverRequests(supabase),
    canManage ? listParticipants(supabase, { activeOnly: true }) : Promise.resolve([]),
    canManage ? listStaff(supabase) : Promise.resolve([]),
  ]);

  const pendingSwaps = swapRequests.filter((r) => r.status === "pending");
  const pendingCovers = coverRequests.filter((r) => r.status === "pending");

  return (
    <div>
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold">Roster</h1>
          <p className="text-sm text-gray-500">Next 14 days · {shifts.length} shifts</p>
        </div>
        {canManage && (
          <ShiftForm
            participants={participants.map((p) => ({ id: p.id, name: p.name }))}
            staff={staff.map((s) => ({ id: s.id, name: s.name }))}
          />
        )}
      </div>

      {(pendingSwaps.length > 0 || pendingCovers.length > 0) && (
        <div className="mb-6 space-y-2">
          <h2 className="text-sm font-semibold text-gray-700">Pending requests</h2>
          {pendingSwaps.map((r) => (
            <div key={r.id} className="flex items-center justify-between rounded-lg border p-3 text-sm">
              <span>
                Swap: <strong>{r.requester?.name}</strong> ↔ <strong>{r.target?.name}</strong>
              </span>
              <RequestActions id={r.id} kind="swap" />
            </div>
          ))}
          {pendingCovers.map((r) => (
            <div key={r.id} className="flex items-center justify-between rounded-lg border p-3 text-sm">
              <span>
                Cover request from <strong>{r.requester?.name}</strong>
                {r.target?.name ? (
                  <>
                    {" "}
                    for <strong>{r.target.name}</strong>
                  </>
                ) : (
                  " (open to all)"
                )}
              </span>
              <RequestActions id={r.id} kind="cover" />
            </div>
          ))}
        </div>
      )}

      <div className="overflow-x-auto rounded-lg border">
        <table className="w-full text-left text-sm">
          <thead className="bg-gray-50 text-xs uppercase text-gray-500">
            <tr>
              <th className="px-4 py-2">Date</th>
              <th className="px-4 py-2">Time</th>
              <th className="px-4 py-2">Participant</th>
              <th className="px-4 py-2">Worker</th>
              <th className="px-4 py-2">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y">
            {shifts.map((shift) => (
              <tr key={shift.id}>
                <td className="px-4 py-2">{shift.shift_date}</td>
                <td className="px-4 py-2 text-gray-600">
                  {shift.start_time}–{shift.end_time}
                </td>
                <td className="px-4 py-2">{shift.participants?.name ?? "—"}</td>
                <td className="px-4 py-2">{shift.support_workers?.name ?? "Unassigned"}</td>
                <td className="px-4 py-2">
                  <Badge tone={shift.status === "cancelled" ? "red" : "gray"}>
                    {shift.status.replace(/_/g, " ")}
                  </Badge>
                </td>
              </tr>
            ))}
            {shifts.length === 0 && (
              <tr>
                <td colSpan={5} className="px-4 py-8 text-center text-gray-400">
                  No shifts scheduled in this window.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
