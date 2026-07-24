import { pgEnum } from "drizzle-orm/pg-core";

// Keep in sync with the `create type` statements in
// supabase/migrations/0001_foundation.sql and 0002_people.sql — those SQL
// files are the source of truth applied to the database; this mirrors them
// for typed queries.
export const userRole = pgEnum("user_role", [
  "super_admin",
  "admin",
  "coordinator",
  "staff",
  "participant",
]);

export const orgStatus = pgEnum("org_status", ["pending", "approved", "rejected", "suspended"]);

export const auState = pgEnum("au_state", ["NSW", "VIC", "QLD", "WA", "SA", "TAS", "ACT", "NT"]);
export const staffCountEstimate = pgEnum("staff_count_estimate", [
  "1-5",
  "6-20",
  "21-50",
  "51-100",
  "100+",
]);
export const participantCountEstimate = pgEnum("participant_count_estimate", [
  "1-10",
  "11-30",
  "31-60",
  "61-100",
  "100+",
]);
export const subscriptionPlan = pgEnum("subscription_plan", [
  "trial",
  "basic",
  "professional",
  "enterprise",
]);

export const workerStatus = pgEnum("worker_status", [
  "available",
  "busy",
  "on_leave",
  "unavailable",
]);

export const intakeStatus = pgEnum("intake_status", [
  "enquiry",
  "assessment",
  "approved",
  "onboarding",
  "active",
]);
export const fundingType = pgEnum("funding_type", [
  "agency_managed",
  "plan_managed",
  "self_managed",
]);

export const employmentType = pgEnum("employment_type", [
  "full_time",
  "part_time",
  "casual",
  "contractor",
]);
export const onboardingStatus = pgEnum("onboarding_status", [
  "not_started",
  "in_progress",
  "awaiting_documents",
  "screening_pending",
  "training_pending",
  "ready_for_review",
  "approved",
  "blocked",
]);
export const onboardingDocType = pgEnum("onboarding_doc_type", [
  "ndis_worker_screening",
  "police_check",
  "wwc_check",
  "right_to_work",
  "driver_licence",
  "employment_contract",
  "code_of_conduct",
  "privacy_agreement",
  "conflict_of_interest",
  "medication_competency",
  "first_aid",
  "qualifications",
  "other",
]);
export const onboardingDocStatus = pgEnum("onboarding_doc_status", [
  "pending",
  "uploaded",
  "sent",
  "signed",
  "complete",
  "not_required",
  "expired",
]);
export const trainingAssignmentStatus = pgEnum("training_assignment_status", [
  "not_started",
  "in_progress",
  "completed",
  "required",
]);
