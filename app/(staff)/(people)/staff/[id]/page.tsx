import { notFound } from "next/navigation";
import Badge from "@/components/ui/Badge";
import { getStaffMember } from "@/lib/data/staff";
import { requireCurrentProfile } from "@/lib/current-profile";

function Field({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div>
      <div className="text-xs uppercase tracking-wide text-gray-500">{label}</div>
      <div className="text-sm">{value || <span className="text-gray-400">—</span>}</div>
    </div>
  );
}

export default async function StaffDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const { supabase } = await requireCurrentProfile();
  const worker = await getStaffMember(supabase, id);
  if (!worker) notFound();

  const complianceChecks: Array<[string, boolean]> = [
    ["NDIS screening on file", Boolean(worker.ndis_worker_screening)],
    ["WWC verified", Boolean(worker.wwc_number)],
    ["First aid verified", worker.first_aid_verified],
    ["CPR verified", worker.cpr_verified],
    ["Induction completed", worker.induction_completed],
  ];

  return (
    <div className="max-w-3xl">
      <div className="mb-6">
        <h1 className="text-2xl font-semibold">{worker.name}</h1>
        <div className="mt-1 flex items-center gap-2">
          <Badge tone="blue">{worker.role_title ?? "Support worker"}</Badge>
          <span className="text-sm text-gray-500">{worker.status.replace("_", " ")}</span>
        </div>
      </div>

      <div className="space-y-6 rounded-lg border p-5">
        <section>
          <h2 className="mb-3 text-sm font-semibold text-gray-700">Contact</h2>
          <div className="grid grid-cols-2 gap-4">
            <Field label="Phone" value={worker.phone} />
            <Field label="Address" value={worker.address} />
            <Field label="Employee ID" value={worker.employee_id} />
            <Field label="Employment start" value={worker.employment_start_date} />
          </div>
        </section>

        <section>
          <h2 className="mb-3 text-sm font-semibold text-gray-700">Compliance</h2>
          <ul className="grid grid-cols-2 gap-2 text-sm">
            {complianceChecks.map(([label, ok]) => (
              <li key={label} className="flex items-center gap-2">
                <span className={ok ? "text-green-600" : "text-red-500"}>{ok ? "✓" : "✕"}</span>
                {label}
              </li>
            ))}
          </ul>
        </section>

        <p className="text-xs text-gray-400">
          Shift history, documents, training, and performance tabs land alongside the Daily Ops
          and Training phases once those entities exist.
        </p>
      </div>
    </div>
  );
}
