// Hand-written row types mirroring supabase/migrations/0001_foundation.sql and
// 0002_people.sql. These are the query-time types (snake_case, matching the
// actual Postgres columns returned by the Supabase client) — distinct from
// lib/db/schema/*.ts, which are Drizzle's camelCase schema definitions used
// for documentation/introspection, not for RLS-respecting runtime queries.
//
// Runtime CRUD in this app goes through the Supabase JS client (using the
// signed-in user's session, so Postgres RLS applies) rather than Drizzle —
// Drizzle over a direct DATABASE_URL connection would run as a Postgres role
// that bypasses RLS, which is only appropriate for privileged contexts
// (migration scripts, service-role cron jobs), not user-facing requests.

export type UserRole = "super_admin" | "admin" | "coordinator" | "staff" | "participant";
export type OrgStatus = "pending" | "approved" | "rejected" | "suspended";
export type WorkerStatus = "available" | "busy" | "on_leave" | "unavailable";
export type IntakeStatus = "enquiry" | "assessment" | "approved" | "onboarding" | "active";
export type FundingType = "agency_managed" | "plan_managed" | "self_managed";
export type EmploymentType = "full_time" | "part_time" | "casual" | "contractor";
export type OnboardingStatus =
  | "not_started"
  | "in_progress"
  | "awaiting_documents"
  | "screening_pending"
  | "training_pending"
  | "ready_for_review"
  | "approved"
  | "blocked";
export type OnboardingDocType =
  | "ndis_worker_screening"
  | "police_check"
  | "wwc_check"
  | "right_to_work"
  | "driver_licence"
  | "employment_contract"
  | "code_of_conduct"
  | "privacy_agreement"
  | "conflict_of_interest"
  | "medication_competency"
  | "first_aid"
  | "qualifications"
  | "other";
export type OnboardingDocStatus =
  | "pending"
  | "uploaded"
  | "sent"
  | "signed"
  | "complete"
  | "not_required"
  | "expired";
export type TrainingAssignmentStatus = "not_started" | "in_progress" | "completed" | "required";

export interface Profile {
  id: string;
  org_id: string | null;
  role: UserRole;
  email: string;
  full_name: string | null;
  created_at: string;
  updated_at: string;
}

export interface Organisation {
  id: string;
  name: string;
  status: OrgStatus;
  contact_name: string | null;
  contact_email: string | null;
  contact_phone: string | null;
  created_at: string;
  updated_at: string;
}

export interface Participant {
  id: string;
  org_id: string;
  profile_id: string | null;
  name: string;
  ndis_number: string;
  date_of_birth: string | null;
  address: string | null;
  phone: string | null;
  email: string | null;
  emergency_contact_name: string | null;
  emergency_contact_phone: string | null;
  emergency_contact_relationship: string | null;
  plan_start_date: string | null;
  plan_end_date: string | null;
  plan_budget: number | null;
  support_goals: string | null;
  risk_assessment: string | null;
  primary_diagnosis: string | null;
  secondary_diagnosis: string | null;
  mobility: string | null;
  medical_information: string | null;
  medication_details: string | null;
  communication_preferences: string | null;
  cultural_considerations: string | null;
  photo_url: string | null;
  consent_obtained: boolean;
  is_active: boolean;
  ndis_services: string[];
  notes: string | null;
  slack_channel: string | null;
  slack_channel_id: string | null;
  created_at: string;
  updated_at: string;
}

export type NewParticipant = Pick<Participant, "name" | "ndis_number"> &
  Partial<
    Omit<Participant, "id" | "org_id" | "name" | "ndis_number" | "created_at" | "updated_at">
  >;

export interface SupportWorker {
  id: string;
  org_id: string;
  profile_id: string;
  name: string;
  employee_id: string | null;
  phone: string | null;
  address: string | null;
  employment_start_date: string | null;
  role_title: string | null;
  department: string | null;
  status: WorkerStatus;
  qualifications: string[];
  ndis_worker_screening: string;
  screening_expiry: string | null;
  first_aid_expiry: string | null;
  induction_completed: boolean;
  photo_url: string | null;
  emergency_contact: string | null;
  notes: string | null;
  wwc_number: string | null;
  wwc_expiry: string | null;
  cpr_verified: boolean;
  cpr_expiry: string | null;
  first_aid_verified: boolean;
  induction_date: string | null;
  base_pay_rate: number | null;
  pay_level: string | null;
  created_at: string;
  updated_at: string;
}

export type NewSupportWorker = Pick<SupportWorker, "name" | "profile_id" | "ndis_worker_screening"> &
  Partial<
    Omit<
      SupportWorker,
      "id" | "org_id" | "name" | "profile_id" | "ndis_worker_screening" | "created_at" | "updated_at"
    >
  >;

export interface ClientIntake {
  id: string;
  org_id: string;
  status: IntakeStatus;
  name: string;
  preferred_name: string | null;
  date_of_birth: string | null;
  gender: string | null;
  pronouns: string | null;
  address: string | null;
  phone: string | null;
  email: string | null;
  ndis_number: string | null;
  plan_start_date: string | null;
  plan_end_date: string | null;
  plan_budget: number | null;
  funding_type: FundingType | null;
  support_goals: string | null;
  required_services: string[];
  primary_diagnosis: string | null;
  medical_information: string | null;
  medication_details: string | null;
  known_allergies: string | null;
  referral_source: string | null;
  consent_info_signed: boolean | null;
  service_agreement_signed: boolean | null;
  privacy_agreement_signed: boolean | null;
  intake_staff_name: string | null;
  intake_date: string | null;
  assigned_to_profile_id: string | null;
  notes: string | null;
  enquiry_date: string | null;
  consent_complete: boolean;
  service_agreement_complete: boolean;
  risks_screened: boolean;
  support_plan_uploaded: boolean;
  worker_matched: boolean;
  continuity_plan_created: boolean;
  participant_id: string | null;
  created_at: string;
  updated_at: string;
}

export type NewClientIntake = Pick<ClientIntake, "name"> &
  Partial<Omit<ClientIntake, "id" | "org_id" | "name" | "created_at" | "updated_at">>;

export interface StaffOnboarding {
  id: string;
  org_id: string;
  support_worker_id: string;
  role_title: string | null;
  employment_type: EmploymentType | null;
  start_date: string | null;
  region: string | null;
  supervisor_profile_id: string | null;
  onboarding_status: OnboardingStatus;
  roster_blocked: boolean;
  roster_approved: boolean;
  readiness_score: number;
  current_step: number;
  profile_completed: boolean;
  employment_details_completed: boolean;
  screening_completed: boolean;
  documents_completed: boolean;
  declarations_completed: boolean;
  training_completed: boolean;
  competency_completed: boolean;
  onboarding_completed: boolean;
  notes: string | null;
  created_at: string;
  updated_at: string;
}

export type NewStaffOnboarding = Pick<StaffOnboarding, "support_worker_id"> &
  Partial<Omit<StaffOnboarding, "id" | "org_id" | "support_worker_id" | "created_at" | "updated_at">>;

export interface OnboardingRequiredDocument {
  id: string;
  staff_onboarding_id: string;
  name: string;
  type: OnboardingDocType;
  status: OnboardingDocStatus;
  required: boolean;
  file_url: string | null;
  expiry_date: string | null;
  uploaded_date: string | null;
}

export type OnboardingChecklistField =
  | "profile_completed"
  | "employment_details_completed"
  | "screening_completed"
  | "documents_completed"
  | "declarations_completed"
  | "training_completed"
  | "competency_completed";

export interface OnboardingTrainingModule {
  id: string;
  staff_onboarding_id: string;
  module_name: string;
  is_mandatory: boolean;
  status: TrainingAssignmentStatus;
  assigned_date: string | null;
  completed_date: string | null;
}
