import { notFound } from "next/navigation";
import Badge from "@/components/ui/Badge";
import { getParticipant } from "@/lib/data/participants";
import { requireCurrentProfile } from "@/lib/current-profile";
import { can } from "@/lib/rbac/policy";
import ToggleActiveButton from "../ToggleActiveButton";

function Field({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div>
      <div className="text-xs uppercase tracking-wide text-gray-500">{label}</div>
      <div className="text-sm">{value || <span className="text-gray-400">—</span>}</div>
    </div>
  );
}

export default async function ParticipantDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const { supabase, profile } = await requireCurrentProfile();
  const participant = await getParticipant(supabase, id);
  if (!participant) notFound();

  const canManage = can(profile.role, "participants.manage");

  return (
    <div className="max-w-3xl">
      <div className="mb-6 flex items-start justify-between">
        <div>
          <h1 className="text-2xl font-semibold">{participant.name}</h1>
          <div className="mt-1 flex items-center gap-2">
            <Badge tone={participant.is_active ? "green" : "gray"}>
              {participant.is_active ? "Active" : "Inactive"}
            </Badge>
            <span className="text-sm text-gray-500">NDIS {participant.ndis_number}</span>
          </div>
        </div>
        {canManage && <ToggleActiveButton id={participant.id} isActive={participant.is_active} />}
      </div>

      <div className="space-y-6 rounded-lg border p-5">
        <section>
          <h2 className="mb-3 text-sm font-semibold text-gray-700">Personal details</h2>
          <div className="grid grid-cols-2 gap-4">
            <Field label="Date of birth" value={participant.date_of_birth} />
            <Field label="Phone" value={participant.phone} />
            <Field label="Email" value={participant.email} />
            <Field label="Address" value={participant.address} />
          </div>
        </section>

        <section>
          <h2 className="mb-3 text-sm font-semibold text-gray-700">Emergency contact</h2>
          <div className="grid grid-cols-2 gap-4">
            <Field label="Name" value={participant.emergency_contact_name} />
            <Field label="Phone" value={participant.emergency_contact_phone} />
            <Field label="Relationship" value={participant.emergency_contact_relationship} />
          </div>
        </section>

        <section>
          <h2 className="mb-3 text-sm font-semibold text-gray-700">NDIS plan</h2>
          <div className="grid grid-cols-2 gap-4">
            <Field label="Plan start" value={participant.plan_start_date} />
            <Field label="Plan end" value={participant.plan_end_date} />
            <Field label="Budget" value={participant.plan_budget ? `$${participant.plan_budget}` : null} />
            <Field label="Services" value={participant.ndis_services.join(", ")} />
          </div>
        </section>

        <section>
          <h2 className="mb-3 text-sm font-semibold text-gray-700">Care</h2>
          <div className="grid grid-cols-2 gap-4">
            <Field label="Primary diagnosis" value={participant.primary_diagnosis} />
            <Field label="Secondary diagnosis" value={participant.secondary_diagnosis} />
          </div>
          <div className="mt-4">
            <Field label="Support goals" value={participant.support_goals} />
          </div>
          <div className="mt-4">
            <Field label="Medical information" value={participant.medical_information} />
          </div>
        </section>

        <p className="text-xs text-gray-400">
          Clinical plans, behaviour &amp; risk, records, and compliance sections land in later
          phases (Care &amp; Plans, Quality &amp; Safety) once those entities exist.
        </p>
      </div>
    </div>
  );
}
