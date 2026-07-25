import Link from "next/link";
import Badge from "@/components/ui/Badge";
import { listTimesheets } from "@/lib/data/timesheets";
import { requireCurrentProfile } from "@/lib/current-profile";
import { can } from "@/lib/rbac/policy";
import GenerateForm from "./GenerateForm";

const STATUS_TONE = {
  draft: "gray",
  submitted: "blue",
  approved: "green",
  paid: "green",
  rejected: "red",
} as const;

export default async function TimesheetsPage() {
  const { supabase, profile } = await requireCurrentProfile();
  const timesheets = await listTimesheets(supabase);
  const canManage = can(profile.role, "timesheets.manage");

  return (
    <div>
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold">Timesheets</h1>
          <p className="text-sm text-gray-500">{timesheets.length} shown</p>
        </div>
        {canManage && <GenerateForm />}
      </div>

      <div className="overflow-x-auto rounded-lg border">
        <table className="w-full text-left text-sm">
          <thead className="bg-gray-50 text-xs uppercase text-gray-500">
            <tr>
              <th className="px-4 py-2">Period</th>
              <th className="px-4 py-2">Worker</th>
              <th className="px-4 py-2">Hours</th>
              <th className="px-4 py-2">Gross pay</th>
              <th className="px-4 py-2">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y">
            {timesheets.map((ts) => (
              <tr key={ts.id}>
                <td className="px-4 py-2">
                  <Link href={`/timesheets/${ts.id}`} className="font-medium hover:underline">
                    {ts.period_label ?? `${ts.period_start_date} – ${ts.period_end_date}`}
                  </Link>
                </td>
                <td className="px-4 py-2">{ts.support_workers?.name ?? "—"}</td>
                <td className="px-4 py-2 text-gray-600">{ts.total_hours}</td>
                <td className="px-4 py-2 text-gray-600">${ts.gross_pay.toFixed(2)}</td>
                <td className="px-4 py-2">
                  <Badge tone={STATUS_TONE[ts.status]}>{ts.status}</Badge>
                </td>
              </tr>
            ))}
            {timesheets.length === 0 && (
              <tr>
                <td colSpan={5} className="px-4 py-8 text-center text-gray-400">
                  No timesheets yet.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
