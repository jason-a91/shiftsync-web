import { notFound } from "next/navigation";
import Badge from "@/components/ui/Badge";
import { getOnboarding } from "@/lib/data/onboarding";
import { requireCurrentProfile } from "@/lib/current-profile";
import { can } from "@/lib/rbac/policy";
import ApproveRosterButton from "../ApproveRosterButton";
import ChecklistToggle from "../ChecklistToggle";
import DocumentStatusSelect from "../DocumentStatusSelect";

export default async function OnboardingDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const { supabase, profile } = await requireCurrentProfile();
  const { onboarding, documents, trainingModules } = await getOnboarding(supabase, id);
  if (!onboarding) notFound();

  const canManage = can(profile.role, "onboarding.manage");
  const allChecksComplete =
    onboarding.profile_completed &&
    onboarding.employment_details_completed &&
    onboarding.screening_completed &&
    onboarding.documents_completed &&
    onboarding.declarations_completed &&
    onboarding.training_completed &&
    onboarding.competency_completed;

  return (
    <div className="max-w-3xl">
      <div className="mb-6 flex items-start justify-between">
        <div>
          <h1 className="text-2xl font-semibold">{onboarding.support_workers?.name ?? "Unknown"}</h1>
          <div className="mt-1 flex items-center gap-2">
            <Badge tone={onboarding.roster_blocked ? "red" : "green"}>
              {onboarding.roster_blocked ? "Roster blocked" : "Roster clear"}
            </Badge>
            <span className="text-sm text-gray-500">{onboarding.onboarding_status.replace(/_/g, " ")}</span>
          </div>
        </div>
        {canManage && !onboarding.roster_approved && allChecksComplete && (
          <ApproveRosterButton id={onboarding.id} />
        )}
      </div>

      <div className="space-y-6 rounded-lg border p-5">
        <section>
          <h2 className="mb-3 text-sm font-semibold text-gray-700">Checklist</h2>
          <div className="grid grid-cols-2 gap-2">
            <ChecklistToggle
              id={onboarding.id}
              field="profile_completed"
              label="Worker details"
              checked={onboarding.profile_completed}
            />
            <ChecklistToggle
              id={onboarding.id}
              field="employment_details_completed"
              label="Employment type"
              checked={onboarding.employment_details_completed}
            />
            <ChecklistToggle
              id={onboarding.id}
              field="screening_completed"
              label="Screening"
              checked={onboarding.screening_completed}
            />
            <ChecklistToggle
              id={onboarding.id}
              field="documents_completed"
              label="Documents"
              checked={onboarding.documents_completed}
            />
            <ChecklistToggle
              id={onboarding.id}
              field="declarations_completed"
              label="Declarations"
              checked={onboarding.declarations_completed}
            />
            <ChecklistToggle
              id={onboarding.id}
              field="training_completed"
              label="Mandatory training"
              checked={onboarding.training_completed}
            />
            <ChecklistToggle
              id={onboarding.id}
              field="competency_completed"
              label="Competency assessment"
              checked={onboarding.competency_completed}
            />
          </div>
        </section>

        <section>
          <h2 className="mb-3 text-sm font-semibold text-gray-700">Required documents</h2>
          <ul className="space-y-2">
            {documents.map((doc) => (
              <li key={doc.id} className="flex items-center justify-between text-sm">
                <span>{doc.name}</span>
                {canManage ? (
                  <DocumentStatusSelect
                    onboardingId={onboarding.id}
                    documentId={doc.id}
                    status={doc.status}
                  />
                ) : (
                  <Badge tone={doc.status === "complete" ? "green" : "gray"}>{doc.status}</Badge>
                )}
              </li>
            ))}
            {documents.length === 0 && <p className="text-sm text-gray-400">No documents required.</p>}
          </ul>
        </section>

        {trainingModules.length > 0 && (
          <section>
            <h2 className="mb-3 text-sm font-semibold text-gray-700">Training modules</h2>
            <ul className="space-y-2 text-sm">
              {trainingModules.map((m) => (
                <li key={m.id} className="flex items-center justify-between">
                  <span>{m.module_name}</span>
                  <Badge tone={m.status === "completed" ? "green" : "gray"}>
                    {m.status.replace(/_/g, " ")}
                  </Badge>
                </li>
              ))}
            </ul>
          </section>
        )}
      </div>
    </div>
  );
}
