import type { SupabaseClient } from "@supabase/supabase-js";
import type { NewSupportWorker, SupportWorker } from "./types";

export interface StaffListFilters {
  search?: string;
}

export async function listStaff(
  supabase: SupabaseClient,
  filters: StaffListFilters = {}
): Promise<SupportWorker[]> {
  let query = supabase.from("support_workers").select("*").order("name", { ascending: true });

  if (filters.search) {
    query = query.or(`name.ilike.%${filters.search}%,role_title.ilike.%${filters.search}%`);
  }

  const { data, error } = await query.returns<SupportWorker[]>();
  if (error) throw error;
  return data;
}

export async function getStaffMember(
  supabase: SupabaseClient,
  id: string
): Promise<SupportWorker | null> {
  const { data, error } = await supabase
    .from("support_workers")
    .select("*")
    .eq("id", id)
    .returns<SupportWorker[]>()
    .maybeSingle();
  if (error) throw error;
  return data;
}

export async function getStaffMemberByProfileId(
  supabase: SupabaseClient,
  profileId: string
): Promise<SupportWorker | null> {
  const { data, error } = await supabase
    .from("support_workers")
    .select("*")
    .eq("profile_id", profileId)
    .returns<SupportWorker[]>()
    .maybeSingle();
  if (error) throw error;
  return data;
}

export async function createStaffMember(
  supabase: SupabaseClient,
  orgId: string,
  input: NewSupportWorker
): Promise<SupportWorker> {
  const { data, error } = await supabase
    .from("support_workers")
    .insert({ ...input, org_id: orgId })
    .select("*")
    .returns<SupportWorker[]>()
    .single();
  if (error) throw error;
  return data;
}

export async function updateStaffMember(
  supabase: SupabaseClient,
  id: string,
  patch: Partial<NewSupportWorker>
): Promise<SupportWorker> {
  const { data, error } = await supabase
    .from("support_workers")
    .update(patch)
    .eq("id", id)
    .select("*")
    .returns<SupportWorker[]>()
    .single();
  if (error) throw error;
  return data;
}
