import { requireCurrentProfile } from "@/lib/current-profile";

function todayIso() {
  return new Date().toISOString().slice(0, 10);
}

function addDays(iso: string, days: number) {
  const d = new Date(`${iso}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

function hoursForShift(shift: {
  hours_worked: number | null;
  actual_start: string | null;
  actual_end: string | null;
  start_time: string;
  end_time: string;
}): number {
  if (shift.hours_worked) return shift.hours_worked;
  if (shift.actual_start && shift.actual_end) {
    return (new Date(shift.actual_end).getTime() - new Date(shift.actual_start).getTime()) / 3_600_000;
  }
  const [sh, sm] = shift.start_time.split(":").map(Number);
  const [eh, em] = shift.end_time.split(":").map(Number);
  return (eh * 60 + em - (sh * 60 + sm)) / 60;
}

export default async function StaffHoursPage({
  searchParams,
}: {
  searchParams: Promise<{ from?: string; to?: string }>;
}) {
  const { supabase } = await requireCurrentProfile();
  const params = await searchParams;
  const from = params.from ?? addDays(todayIso(), -13);
  const to = params.to ?? todayIso();

  const { data: shifts, error } = await supabase
    .from("shift_assignments")
    .select(
      "support_worker_id, hours_worked, actual_start, actual_end, start_time, end_time, support_workers!shift_assignments_support_worker_id_fkey(id, name)"
    )
    .eq("status", "completed")
    .gte("shift_date", from)
    .lte("shift_date", to)
    .returns<
      Array<{
        support_worker_id: string;
        hours_worked: number | null;
        actual_start: string | null;
        actual_end: string | null;
        start_time: string;
        end_time: string;
        support_workers: { id: string; name: string } | null;
      }>
    >();
  if (error) throw error;

  const byWorker = new Map<string, { name: string; hours: number; shiftCount: number }>();
  for (const shift of shifts ?? []) {
    const key = shift.support_worker_id;
    const entry = byWorker.get(key) ?? { name: shift.support_workers?.name ?? "Unknown", hours: 0, shiftCount: 0 };
    entry.hours += hoursForShift(shift);
    entry.shiftCount += 1;
    byWorker.set(key, entry);
  }

  const rows = Array.from(byWorker.values()).sort((a, b) => b.hours - a.hours);

  return (
    <div>
      <div className="mb-6">
        <h1 className="text-2xl font-semibold">Staff hours</h1>
        <p className="text-sm text-gray-500">
          {from} – {to}
        </p>
      </div>

      <form className="mb-4 flex gap-3">
        <input type="date" name="from" defaultValue={from} className="rounded-md border px-3 py-1.5 text-sm" />
        <input type="date" name="to" defaultValue={to} className="rounded-md border px-3 py-1.5 text-sm" />
        <button type="submit" className="rounded-md border px-3 py-1.5 text-sm font-medium hover:bg-gray-50">
          Apply
        </button>
      </form>

      <div className="overflow-x-auto rounded-lg border">
        <table className="w-full text-left text-sm">
          <thead className="bg-gray-50 text-xs uppercase text-gray-500">
            <tr>
              <th className="px-4 py-2">Worker</th>
              <th className="px-4 py-2">Shifts</th>
              <th className="px-4 py-2">Total hours</th>
              <th className="px-4 py-2">Avg hours/shift</th>
            </tr>
          </thead>
          <tbody className="divide-y">
            {rows.map((row) => (
              <tr key={row.name}>
                <td className="px-4 py-2 font-medium">{row.name}</td>
                <td className="px-4 py-2 text-gray-600">{row.shiftCount}</td>
                <td className="px-4 py-2 text-gray-600">{row.hours.toFixed(1)}</td>
                <td className="px-4 py-2 text-gray-600">{(row.hours / row.shiftCount).toFixed(1)}</td>
              </tr>
            ))}
            {rows.length === 0 && (
              <tr>
                <td colSpan={4} className="px-4 py-8 text-center text-gray-400">
                  No completed shifts in this range.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
