import Link from "next/link";
import Badge from "@/components/ui/Badge";
import { listIntakes } from "@/lib/data/intakes";
import type { ClientIntake, IntakeStatus } from "@/lib/data/types";
import { requireCurrentProfile } from "@/lib/current-profile";
import { can } from "@/lib/rbac/policy";
import AdvanceButton from "./AdvanceButton";
import IntakeForm from "./IntakeForm";

const STATUS_TONE: Record<IntakeStatus, "gray" | "blue" | "amber" | "green"> = {
  enquiry: "gray",
  assessment: "blue",
  approved: "amber",
  onboarding: "amber",
  active: "green",
};

const READINESS_CHECKS: Array<keyof ClientIntake> = [
  "consent_complete",
  "service_agreement_complete",
  "risks_screened",
  "support_plan_uploaded",
  "worker_matched",
  "continuity_plan_created",
];

export default async function IntakeRegisterPage() {
  const { supabase, profile } = await requireCurrentProfile();
  const intakes = await listIntakes(supabase);
  const canManage = can(profile.role, "intakes.manage");

  return (
    <div>
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold">Client intake</h1>
          <p className="text-sm text-gray-500">{intakes.length} in the pipeline</p>
        </div>
        {canManage && <IntakeForm />}
      </div>

      <div className="space-y-3">
        {intakes.map((intake) => {
          const readinessCount = READINESS_CHECKS.filter((k) => intake[k]).length;
          const readinessPct = Math.round((readinessCount / READINESS_CHECKS.length) * 100);

          return (
            <div key={intake.id} className="flex items-center justify-between rounded-lg border p-4">
              <div>
                <Link href={`/intake/${intake.id}`} className="font-medium hover:underline">
                  {intake.name}
                </Link>
                <div className="mt-1 flex items-center gap-2 text-xs text-gray-500">
                  <Badge tone={STATUS_TONE[intake.status]}>{intake.status}</Badge>
                  <span>Readiness {readinessPct}%</span>
                  {intake.ndis_number && <span>NDIS {intake.ndis_number}</span>}
                </div>
              </div>
              {canManage && <AdvanceButton id={intake.id} status={intake.status} />}
            </div>
          );
        })}
        {intakes.length === 0 && (
          <p className="rounded-lg border border-dashed p-8 text-center text-gray-400">
            No enquiries yet.
          </p>
        )}
      </div>
    </div>
  );
}
