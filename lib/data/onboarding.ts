import type { SupabaseClient } from "@supabase/supabase-js";
import type {
  NewStaffOnboarding,
  OnboardingRequiredDocument,
  OnboardingTrainingModule,
  StaffOnboarding,
} from "./types";

export interface StaffOnboardingWithWorker extends StaffOnboarding {
  support_workers: { id: string; name: string; role_title: string | null } | null;
}

export async function listOnboardings(supabase: SupabaseClient): Promise<StaffOnboardingWithWorker[]> {
  const { data, error } = await supabase
    .from("staff_onboardings")
    .select("*, support_workers(id, name, role_title)")
    .order("created_at", { ascending: false })
    .returns<StaffOnboardingWithWorker[]>();
  if (error) throw error;
  return data;
}

export async function getOnboarding(
  supabase: SupabaseClient,
  id: string
): Promise<{
  onboarding: StaffOnboardingWithWorker | null;
  documents: OnboardingRequiredDocument[];
  trainingModules: OnboardingTrainingModule[];
}> {
  const [onboardingRes, documentsRes, trainingRes] = await Promise.all([
    supabase
      .from("staff_onboardings")
      .select("*, support_workers(id, name, role_title)")
      .eq("id", id)
      .returns<StaffOnboardingWithWorker[]>()
      .maybeSingle(),
    supabase
      .from("onboarding_required_documents")
      .select("*")
      .eq("staff_onboarding_id", id)
      .returns<OnboardingRequiredDocument[]>(),
    supabase
      .from("onboarding_training_modules")
      .select("*")
      .eq("staff_onboarding_id", id)
      .returns<OnboardingTrainingModule[]>(),
  ]);

  if (onboardingRes.error) throw onboardingRes.error;
  if (documentsRes.error) throw documentsRes.error;
  if (trainingRes.error) throw trainingRes.error;

  return {
    onboarding: onboardingRes.data,
    documents: documentsRes.data ?? [],
    trainingModules: trainingRes.data ?? [],
  };
}

// Default checklist for a new worker. Kept intentionally small for Phase 1 —
// org-configurable document/training requirements are a natural follow-up
// once there's more than one organisation's worth of onboarding data to learn
// requirements from.
const DEFAULT_REQUIRED_DOCUMENTS: Array<{ name: string; type: OnboardingRequiredDocument["type"] }> = [
  { name: "NDIS Worker Screening", type: "ndis_worker_screening" },
  { name: "Working With Children Check", type: "wwc_check" },
  { name: "Right to Work", type: "right_to_work" },
  { name: "Employment Contract", type: "employment_contract" },
  { name: "Code of Conduct Acknowledgement", type: "code_of_conduct" },
];

export async function createOnboarding(
  supabase: SupabaseClient,
  orgId: string,
  input: NewStaffOnboarding
): Promise<StaffOnboarding> {
  const { data: onboarding, error } = await supabase
    .from("staff_onboardings")
    .insert({ ...input, org_id: orgId })
    .select("*")
    .returns<StaffOnboarding[]>()
    .single();
  if (error) throw error;

  const { error: docsError } = await supabase.from("onboarding_required_documents").insert(
    DEFAULT_REQUIRED_DOCUMENTS.map((doc) => ({
      staff_onboarding_id: onboarding.id,
      name: doc.name,
      type: doc.type,
    }))
  );
  if (docsError) throw docsError;

  return onboarding;
}

export async function updateOnboarding(
  supabase: SupabaseClient,
  id: string,
  patch: Partial<NewStaffOnboarding>
): Promise<StaffOnboarding> {
  const { data, error } = await supabase
    .from("staff_onboardings")
    .update(patch)
    .eq("id", id)
    .select("*")
    .returns<StaffOnboarding[]>()
    .single();
  if (error) throw error;
  return data;
}

export async function updateOnboardingDocumentStatus(
  supabase: SupabaseClient,
  documentId: string,
  status: OnboardingRequiredDocument["status"]
): Promise<void> {
  const { error } = await supabase
    .from("onboarding_required_documents")
    .update({ status, uploaded_date: status === "complete" ? new Date().toISOString() : null })
    .eq("id", documentId);
  if (error) throw error;
}
