import type { SupabaseClient } from "@supabase/supabase-js";
import type {
  CareInstruction,
  CareInstructionAcknowledgement,
  InstructionAudience,
} from "./types";

export type CareInstructionWithParticipant = CareInstruction;

export interface AllocatedWorker {
  profile_id: string;
  name: string;
}

export interface InstructionInput {
  participant_id: string;
  participant_name: string;
  title: string;
  body: string;
  audience: InstructionAudience;
  review_date: string | null;
}

// Row-level security decides what comes back: managers see every instruction,
// workers see only published ones for participants they are allocated to.
export async function listInstructions(supabase: SupabaseClient): Promise<CareInstructionWithParticipant[]> {
  const { data, error } = await supabase
    .from("care_instructions")
    .select("*")
    .order("updated_at", { ascending: false })
    .returns<CareInstructionWithParticipant[]>();
  if (error) throw error;
  return data;
}

export async function getInstruction(supabase: SupabaseClient, id: string): Promise<CareInstruction | null> {
  const { data, error } = await supabase
    .from("care_instructions")
    .select("*")
    .eq("id", id)
    .returns<CareInstruction[]>()
    .maybeSingle();
  if (error) throw error;
  return data;
}

export async function listAcknowledgements(
  supabase: SupabaseClient,
  instructionIds: string[]
): Promise<CareInstructionAcknowledgement[]> {
  if (instructionIds.length === 0) return [];
  const { data, error } = await supabase
    .from("care_instruction_acknowledgements")
    .select("*")
    .in("instruction_id", instructionIds)
    .returns<CareInstructionAcknowledgement[]>();
  if (error) throw error;
  return data;
}

// Same rule as is_allocated_to_participant() in the database: an explicit
// participant_staff_access row, or a non-cancelled shift (primary or backup)
// dated within the last 14 days or later. Manager-only (needs org-wide reads).
export async function listAllocatedWorkers(
  supabase: SupabaseClient,
  participantIds: string[]
): Promise<Map<string, AllocatedWorker[]>> {
  const result = new Map<string, AllocatedWorker[]>();
  if (participantIds.length === 0) return result;

  const since = new Date();
  since.setUTCDate(since.getUTCDate() - 14);

  const [shiftsRes, accessRes, workersRes] = await Promise.all([
    supabase
      .from("shift_assignments")
      .select("participant_id, support_worker_id, backup_support_worker_id")
      .in("participant_id", participantIds)
      .neq("status", "cancelled")
      .gte("shift_date", since.toISOString().slice(0, 10))
      .returns<
        { participant_id: string; support_worker_id: string; backup_support_worker_id: string | null }[]
      >(),
    supabase
      .from("participant_staff_access")
      .select("participant_id, profile_id")
      .in("participant_id", participantIds)
      .returns<{ participant_id: string; profile_id: string }[]>(),
    supabase
      .from("support_workers")
      .select("id, name, profile_id")
      .returns<{ id: string; name: string; profile_id: string }[]>(),
  ]);
  if (shiftsRes.error) throw shiftsRes.error;
  if (accessRes.error) throw accessRes.error;
  if (workersRes.error) throw workersRes.error;

  const workerById = new Map(workersRes.data.map((w) => [w.id, w]));
  const workerByProfile = new Map(workersRes.data.map((w) => [w.profile_id, w]));
  const byParticipant = new Map<string, Map<string, AllocatedWorker>>();

  function add(participantId: string, worker: { name: string; profile_id: string } | undefined) {
    if (!worker) return;
    const m = byParticipant.get(participantId) ?? new Map<string, AllocatedWorker>();
    m.set(worker.profile_id, { profile_id: worker.profile_id, name: worker.name });
    byParticipant.set(participantId, m);
  }

  for (const s of shiftsRes.data) {
    add(s.participant_id, workerById.get(s.support_worker_id));
    if (s.backup_support_worker_id) add(s.participant_id, workerById.get(s.backup_support_worker_id));
  }
  for (const a of accessRes.data) {
    // Access rows can name any staff profile; fall back to no name if they
    // have no support_workers record.
    add(a.participant_id, workerByProfile.get(a.profile_id) ?? { name: "Staff member", profile_id: a.profile_id });
  }

  for (const [pid, m] of byParticipant) result.set(pid, [...m.values()]);
  return result;
}

export async function createInstruction(
  supabase: SupabaseClient,
  orgId: string,
  createdBy: string,
  input: InstructionInput,
  publish: boolean
): Promise<CareInstruction> {
  const { data, error } = await supabase
    .from("care_instructions")
    .insert({
      ...input,
      org_id: orgId,
      created_by: createdBy,
      status: publish ? "published" : "draft",
      published_at: publish ? new Date().toISOString() : null,
    })
    .select("*")
    .returns<CareInstruction[]>()
    .single();
  if (error) throw error;
  return data;
}

// Publishing a previously published instruction bumps the version so workers
// must acknowledge the new wording. Saving as draft takes it off the workers' view.
export async function updateInstruction(
  supabase: SupabaseClient,
  existing: CareInstruction,
  input: Omit<InstructionInput, "participant_id">,
  publish: boolean
): Promise<CareInstruction> {
  const patch = publish
    ? {
        ...input,
        status: "published" as const,
        published_at: new Date().toISOString(),
        version: existing.published_at ? existing.version + 1 : existing.version,
      }
    : { ...input, status: "draft" as const };

  const { data, error } = await supabase
    .from("care_instructions")
    .update(patch)
    .eq("id", existing.id)
    .select("*")
    .returns<CareInstruction[]>()
    .single();
  if (error) throw error;
  return data;
}

export async function deleteInstruction(supabase: SupabaseClient, id: string): Promise<void> {
  const { error } = await supabase.from("care_instructions").delete().eq("id", id);
  if (error) throw error;
}

export async function acknowledgeInstruction(
  supabase: SupabaseClient,
  orgId: string,
  profileId: string,
  instructionId: string,
  version: number
): Promise<void> {
  const { error } = await supabase
    .from("care_instruction_acknowledgements")
    .upsert(
      { org_id: orgId, instruction_id: instructionId, profile_id: profileId, version },
      { onConflict: "instruction_id,profile_id,version", ignoreDuplicates: true }
    );
  if (error) throw error;
}
