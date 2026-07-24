import type { SupabaseClient } from "@supabase/supabase-js";
import type { ClientIntake, IntakeStatus, NewClientIntake } from "./types";

export async function listIntakes(
  supabase: SupabaseClient,
  filters: { status?: IntakeStatus } = {}
): Promise<ClientIntake[]> {
  let query = supabase.from("client_intakes").select("*").order("created_at", { ascending: false });

  if (filters.status) {
    query = query.eq("status", filters.status);
  }

  const { data, error } = await query.returns<ClientIntake[]>();
  if (error) throw error;
  return data;
}

export async function getIntake(supabase: SupabaseClient, id: string): Promise<ClientIntake | null> {
  const { data, error } = await supabase
    .from("client_intakes")
    .select("*")
    .eq("id", id)
    .returns<ClientIntake[]>()
    .maybeSingle();
  if (error) throw error;
  return data;
}

export async function createIntake(
  supabase: SupabaseClient,
  orgId: string,
  input: NewClientIntake
): Promise<ClientIntake> {
  const { data, error } = await supabase
    .from("client_intakes")
    .insert({ ...input, org_id: orgId })
    .select("*")
    .returns<ClientIntake[]>()
    .single();
  if (error) throw error;
  return data;
}

export async function updateIntake(
  supabase: SupabaseClient,
  id: string,
  patch: Partial<NewClientIntake>
): Promise<ClientIntake> {
  const { data, error } = await supabase
    .from("client_intakes")
    .update(patch)
    .eq("id", id)
    .select("*")
    .returns<ClientIntake[]>()
    .single();
  if (error) throw error;
  return data;
}

// Promotes an intake to a Participant record, mirroring the Base44 app's
// "Create Participant Profile Now" action. Copies the fields Participant and
// ClientIntake share, links the intake back to the new participant, and
// marks the intake active. Does not attempt NDIS-number/name dedup — with a
// single self-service org this is safe to defer until it's actually needed.
export async function promoteIntakeToParticipant(
  supabase: SupabaseClient,
  intake: ClientIntake
): Promise<string> {
  const { data: participant, error: insertError } = await supabase
    .from("participants")
    .insert({
      org_id: intake.org_id,
      name: intake.name,
      ndis_number: intake.ndis_number ?? "",
      date_of_birth: intake.date_of_birth,
      address: intake.address,
      phone: intake.phone,
      email: intake.email,
      plan_start_date: intake.plan_start_date,
      plan_end_date: intake.plan_end_date,
      plan_budget: intake.plan_budget,
      support_goals: intake.support_goals,
      primary_diagnosis: intake.primary_diagnosis,
      medical_information: intake.medical_information,
      medication_details: intake.medication_details,
      ndis_services: intake.required_services,
    })
    .select("id")
    .returns<{ id: string }[]>()
    .single();
  if (insertError) throw insertError;

  const { error: updateError } = await supabase
    .from("client_intakes")
    .update({ status: "active", participant_id: participant.id })
    .eq("id", intake.id);
  if (updateError) throw updateError;

  return participant.id;
}
