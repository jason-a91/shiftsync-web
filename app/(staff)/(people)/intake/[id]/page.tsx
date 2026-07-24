import { notFound } from "next/navigation";
import Badge from "@/components/ui/Badge";
import { getIntake } from "@/lib/data/intakes";
import { requireCurrentProfile } from "@/lib/current-profile";
import { can } from "@/lib/rbac/policy";
import AdvanceButton from "../AdvanceButton";

function Field({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div>
      <div className="text-xs uppercase tracking-wide text-gray-500">{label}</div>
      <div className="text-sm">{value || <span className="text-gray-400">—</span>}</div>
    </div>
  );
}

export default async function IntakeDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { supabase, profile } = await requireCurrentProfile();
  const intake = await getIntake(supabase, id);
  if (!intake) notFound();

  const canManage = can(profile.role, "intakes.manage");

  const readinessChecks: Array<[string, boolean]> = [
    ["Consent complete", intake.consent_complete],
    ["Service agreement complete", intake.service_agreement_complete],
    ["Risks screened", intake.risks_screened],
    ["Support plan uploaded", intake.support_plan_uploaded],
    ["Worker matched", intake.worker_matched],
    ["Continuity plan created", intake.continuity_plan_created],
  ];

  return (
    <div className="max-w-3xl">
      <div className="mb-6 flex items-start justify-between">
        <div>
          <h1 className="text-2xl font-semibold">{intake.name}</h1>
          <div className="mt-1">
            <Badge tone="blue">{intake.status}</Badge>
          </div>
        </div>
        {canManage && <AdvanceButton id={intake.id} status={intake.status} />}
      </div>

      <div className="space-y-6 rounded-lg border p-5">
        <section>
          <h2 className="mb-3 text-sm font-semibold text-gray-700">Details</h2>
          <div className="grid grid-cols-2 gap-4">
            <Field label="NDIS number" value={intake.ndis_number} />
            <Field label="Date of birth" value={intake.date_of_birth} />
            <Field label="Phone" value={intake.phone} />
            <Field label="Email" value={intake.email} />
            <Field label="Referral source" value={intake.referral_source} />
            <Field label="Enquiry date" value={intake.enquiry_date} />
          </div>
        </section>

        <section>
          <h2 className="mb-3 text-sm font-semibold text-gray-700">Support</h2>
          <Field label="Support goals" value={intake.support_goals} />
          <div className="mt-4">
            <Field label="Primary diagnosis" value={intake.primary_diagnosis} />
          </div>
        </section>

        <section>
          <h2 className="mb-3 text-sm font-semibold text-gray-700">Readiness checklist</h2>
          <ul className="grid grid-cols-2 gap-2 text-sm">
            {readinessChecks.map(([label, ok]) => (
              <li key={label} className="flex items-center gap-2">
                <span className={ok ? "text-green-600" : "text-gray-300"}>{ok ? "✓" : "○"}</span>
                {label}
              </li>
            ))}
          </ul>
          <p className="mt-3 text-xs text-gray-400">
            Toggling these (document upload, risk screening, worker matching, continuity plan
            builder) is a follow-up pass — Phase 1 covers the intake record and status pipeline.
          </p>
        </section>

        {intake.participant_id && (
          <p className="text-sm text-green-700">
            Promoted to participant record.
          </p>
        )}
      </div>
    </div>
  );
}
