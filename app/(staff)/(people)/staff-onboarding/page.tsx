import Link from "next/link";
import Badge from "@/components/ui/Badge";
import { listOnboardings } from "@/lib/data/onboarding";
import { listStaff } from "@/lib/data/staff";
import { requireCurrentProfile } from "@/lib/current-profile";
import { can } from "@/lib/rbac/policy";
import StartOnboardingForm from "./StartOnboardingForm";

const STATUS_TONE = {
  not_started: "gray",
  in_progress: "blue",
  awaiting_documents: "amber",
  screening_pending: "amber",
  training_pending: "amber",
  ready_for_review: "blue",
  approved: "green",
  blocked: "red",
} as const;

export default async function StaffOnboardingPage() {
  const { supabase, profile } = await requireCurrentProfile();
  const [onboardings, staff] = await Promise.all([listOnboardings(supabase), listStaff(supabase)]);
  const canManage = can(profile.role, "onboarding.manage");

  const onboardedWorkerIds = new Set(onboardings.map((o) => o.support_worker_id));
  const eligibleWorkers = staff
    .filter((s) => !onboardedWorkerIds.has(s.id))
    .map((s) => ({ id: s.id, name: s.name }));

  return (
    <div>
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold">Staff onboarding</h1>
          <p className="text-sm text-gray-500">{onboardings.length} in progress or complete</p>
        </div>
        {canManage && <StartOnboardingForm eligibleWorkers={eligibleWorkers} />}
      </div>

      <div className="space-y-3">
        {onboardings.map((o) => (
          <Link
            key={o.id}
            href={`/staff-onboarding/${o.id}`}
            className="block rounded-lg border p-4 hover:bg-gray-50"
          >
            <div className="flex items-center justify-between">
              <div>
                <div className="font-medium">{o.support_workers?.name ?? "Unknown"}</div>
                <div className="mt-1 flex items-center gap-2 text-xs text-gray-500">
                  <Badge tone={STATUS_TONE[o.onboarding_status]}>
                    {o.onboarding_status.replace(/_/g, " ")}
                  </Badge>
                  <span>Readiness {Number(o.readiness_score)}%</span>
                  {o.roster_blocked && <span className="text-red-500">Roster blocked</span>}
                </div>
              </div>
            </div>
          </Link>
        ))}
        {onboardings.length === 0 && (
          <p className="rounded-lg border border-dashed p-8 text-center text-gray-400">
            No onboarding records yet.
          </p>
        )}
      </div>
    </div>
  );
}
