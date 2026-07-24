import type { SupabaseClient } from "@supabase/supabase-js";
import type { NewParticipant, Participant } from "./types";

export interface ParticipantListFilters {
  search?: string;
  activeOnly?: boolean;
}

export async function listParticipants(
  supabase: SupabaseClient,
  filters: ParticipantListFilters = {}
): Promise<Participant[]> {
  let query = supabase.from("participants").select("*").order("name", { ascending: true });

  if (filters.activeOnly) {
    query = query.eq("is_active", true);
  }
  if (filters.search) {
    query = query.or(`name.ilike.%${filters.search}%,ndis_number.ilike.%${filters.search}%`);
  }

  const { data, error } = await query.returns<Participant[]>();
  if (error) throw error;
  return data;
}

export async function getParticipant(
  supabase: SupabaseClient,
  id: string
): Promise<Participant | null> {
  const { data, error } = await supabase
    .from("participants")
    .select("*")
    .eq("id", id)
    .returns<Participant[]>()
    .maybeSingle();
  if (error) throw error;
  return data;
}

export async function createParticipant(
  supabase: SupabaseClient,
  orgId: string,
  input: NewParticipant
): Promise<Participant> {
  const { data, error } = await supabase
    .from("participants")
    .insert({ ...input, org_id: orgId })
    .select("*")
    .returns<Participant[]>()
    .single();
  if (error) throw error;
  return data;
}

export async function updateParticipant(
  supabase: SupabaseClient,
  id: string,
  patch: Partial<NewParticipant>
): Promise<Participant> {
  const { data, error } = await supabase
    .from("participants")
    .update(patch)
    .eq("id", id)
    .select("*")
    .returns<Participant[]>()
    .single();
  if (error) throw error;
  return data;
}
