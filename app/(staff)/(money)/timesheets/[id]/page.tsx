import { notFound } from "next/navigation";
import Badge from "@/components/ui/Badge";
import { getStaffMemberByProfileId } from "@/lib/data/staff";
import { getTimesheetWithLineItems } from "@/lib/data/timesheets";
import { requireCurrentProfile } from "@/lib/current-profile";
import { can } from "@/lib/rbac/policy";
import TimesheetActions from "../TimesheetActions";

export default async function TimesheetDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { supabase, profile } = await requireCurrentProfile();
  const { timesheet, lineItems } = await getTimesheetWithLineItems(supabase, id);
  if (!timesheet) notFound();

  const canManage = can(profile.role, "timesheets.manage");
  const myWorkerRecord = await getStaffMemberByProfileId(supabase, profile.id);
  const isOwner = myWorkerRecord?.id === timesheet.support_worker_id;

  return (
    <div className="max-w-3xl">
      <div className="mb-6 flex items-start justify-between">
        <div>
          <h1 className="text-2xl font-semibold">{timesheet.support_workers?.name}</h1>
          <p className="text-sm text-gray-500">
            {timesheet.period_label ?? `${timesheet.period_start_date} – ${timesheet.period_end_date}`}
          </p>
        </div>
        <Badge tone="blue">{timesheet.status}</Badge>
      </div>

      <div className="mb-4">
        <TimesheetActions id={timesheet.id} status={timesheet.status} isOwner={isOwner} canManage={canManage} />
      </div>

      <div className="mb-6 grid grid-cols-4 gap-4 rounded-lg border p-4 text-sm">
        <div>
          <div className="text-xs text-gray-500">Hours</div>
          <div className="font-semibold">{timesheet.total_hours}</div>
        </div>
        <div>
          <div className="text-xs text-gray-500">Gross pay</div>
          <div className="font-semibold">${timesheet.gross_pay.toFixed(2)}</div>
        </div>
        <div>
          <div className="text-xs text-gray-500">Billable total</div>
          <div className="font-semibold">${timesheet.billable_total.toFixed(2)}</div>
        </div>
        <div>
          <div className="text-xs text-gray-500">Margin</div>
          <div className="font-semibold">${timesheet.margin.toFixed(2)}</div>
        </div>
      </div>

      <div className="overflow-x-auto rounded-lg border">
        <table className="w-full text-left text-sm">
          <thead className="bg-gray-50 text-xs uppercase text-gray-500">
            <tr>
              <th className="px-4 py-2">Date</th>
              <th className="px-4 py-2">Support type</th>
              <th className="px-4 py-2">Hours</th>
              <th className="px-4 py-2">Rate type</th>
              <th className="px-4 py-2">Pay</th>
            </tr>
          </thead>
          <tbody className="divide-y">
            {lineItems.map((li) => (
              <tr key={li.id}>
                <td className="px-4 py-2">{li.shift_date}</td>
                <td className="px-4 py-2">{li.support_type}</td>
                <td className="px-4 py-2">{li.hours}</td>
                <td className="px-4 py-2 text-gray-600">{li.rate_type?.replace(/_/g, " ")}</td>
                <td className="px-4 py-2">${li.pay_amount?.toFixed(2)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {timesheet.rejected_reason && (
        <p className="mt-4 text-sm text-red-600">Rejected: {timesheet.rejected_reason}</p>
      )}
      {timesheet.manager_signature && (
        <p className="mt-4 text-sm text-gray-500">
          Approved by {timesheet.manager_signature} on {timesheet.approved_date}
        </p>
      )}
    </div>
  );
}
