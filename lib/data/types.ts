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

// --- Phase 2 (Daily ops) ---

export type ShiftStatus =
  | "draft"
  | "published"
  | "offered"
  | "accepted"
  | "confirmed"
  | "checked_in"
  | "checked_out"
  | "notes_submitted"
  | "manager_reviewed"
  | "payroll_ready"
  | "completed"
  | "cancelled";
export type RecurrencePattern = "once" | "daily" | "weekly" | "fortnightly" | "monthly";
export type RequestStatus = "pending" | "accepted" | "declined" | "cancelled";
export type SessionStatus = "scheduled" | "in_progress" | "completed" | "cancelled";
export type SessionApprovalStatus =
  | "pending_approval"
  | "approved"
  | "rejected"
  | "participant_confirmed"
  | "participant_disputed";
export type NoteTemplate = "core" | "soap" | "recovery";
export type ParticipantMood = "positive" | "neutral" | "negative" | "anxious" | "excited";
export type TaskPriority = "low" | "medium" | "high" | "urgent";
export type TaskStatus = "pending" | "in_progress" | "completed" | "cancelled";
export type MessagePriority = "normal" | "high" | "urgent";
export type NotificationType =
  | "compliance_expiry"
  | "shift_assigned"
  | "incident_reminder"
  | "document_expiring"
  | "general";
export type NotificationPriority = "low" | "medium" | "high" | "critical";

export interface ShiftAssignment {
  id: string;
  org_id: string;
  participant_id: string;
  support_worker_id: string;
  backup_support_worker_id: string | null;
  shift_date: string;
  start_time: string;
  end_time: string;
  location: string | null;
  support_type: string;
  service_type: string | null;
  required_skills: string[];
  notes: string | null;
  recurrence_pattern: RecurrencePattern;
  recurrence_end_date: string | null;
  status: ShiftStatus;
  actual_start: string | null;
  actual_end: string | null;
  check_in_location: string | null;
  check_out_location: string | null;
  shift_notes_submitted: boolean;
  hours_worked: number | null;
  is_critical_support: boolean;
  backup_required: boolean;
  created_at: string;
  updated_at: string;
}

export type NewShiftAssignment = Pick<
  ShiftAssignment,
  "participant_id" | "support_worker_id" | "shift_date" | "start_time" | "end_time" | "support_type"
> &
  Partial<
    Omit<
      ShiftAssignment,
      | "id"
      | "org_id"
      | "participant_id"
      | "support_worker_id"
      | "shift_date"
      | "start_time"
      | "end_time"
      | "support_type"
      | "created_at"
      | "updated_at"
    >
  >;

export interface ShiftSwapRequest {
  id: string;
  org_id: string;
  requester_support_worker_id: string;
  requester_shift_id: string;
  target_support_worker_id: string;
  target_shift_id: string | null;
  message: string | null;
  status: RequestStatus;
  responded_at: string | null;
  response_note: string | null;
  created_at: string;
}

export interface ShiftCoverRequest {
  id: string;
  org_id: string;
  shift_id: string;
  requester_support_worker_id: string;
  request_type: "cover" | "swap";
  target_support_worker_id: string | null;
  swap_shift_id: string | null;
  message: string | null;
  status: RequestStatus;
  created_at: string;
}

export interface StaffAvailability {
  id: string;
  org_id: string;
  support_worker_id: string;
  entry_type: "recurring" | "leave";
  recurring_days: number[];
  start_time: string | null;
  end_time: string | null;
  status: "available" | "unavailable" | "preferred";
  leave_start_date: string | null;
  leave_end_date: string | null;
  leave_reason: string | null;
  notes: string | null;
  is_active: boolean;
}

export interface SupportSession {
  id: string;
  org_id: string;
  participant_id: string;
  shift_assignment_id: string | null;
  support_worker_id: string;
  service_date: string | null;
  scheduled_start: string;
  scheduled_end: string | null;
  actual_start: string | null;
  actual_end: string | null;
  hours_of_support: number | null;
  status: SessionStatus;
  approval_status: SessionApprovalStatus;
  admin_rejection_reason: string | null;
  admin_approved_by: string | null;
  admin_approved_date: string | null;
  ndis_service_code: string | null;
  ndis_service_name: string | null;
  note_template: NoteTemplate;
  support_provided: string | null;
  goals_addressed: string | null;
  participant_mood: ParticipantMood | null;
  progress_notes: string | null;
  incidents_reported: boolean;
  medication_administered: boolean;
  medication_notes: string | null;
  location: string | null;
  next_session_notes: string | null;
  participant_signature: string | null;
  soap_subjective: string | null;
  soap_objective: string | null;
  soap_assessment: string | null;
  soap_plan: string | null;
  created_at: string;
  updated_at: string;
}

export type NewSupportSession = Pick<
  SupportSession,
  "participant_id" | "support_worker_id" | "scheduled_start"
> &
  Partial<
    Omit<
      SupportSession,
      "id" | "org_id" | "participant_id" | "support_worker_id" | "scheduled_start" | "created_at" | "updated_at"
    >
  >;

export interface Task {
  id: string;
  org_id: string;
  title: string;
  description: string | null;
  participant_id: string | null;
  assigned_to_support_worker_id: string;
  assigned_by_profile_id: string | null;
  due_date: string | null;
  priority: TaskPriority;
  status: TaskStatus;
  notes: string | null;
  escalated: boolean;
  created_at: string;
  updated_at: string;
}

export type NewTask = Pick<Task, "title" | "assigned_to_support_worker_id"> &
  Partial<Omit<Task, "id" | "org_id" | "title" | "assigned_to_support_worker_id" | "created_at" | "updated_at">>;

export interface TaskSubtask {
  id: string;
  task_id: string;
  title: string;
  completed: boolean;
  position: number;
}

export interface Message {
  id: string;
  org_id: string;
  sender_profile_id: string;
  recipient_profile_id: string;
  subject: string;
  content: string;
  is_read: boolean;
  read_at: string | null;
  participant_id: string | null;
  priority: MessagePriority;
  thread_id: string;
  created_at: string;
}

export type NewMessage = Pick<Message, "recipient_profile_id" | "subject" | "content"> &
  Partial<Pick<Message, "priority" | "participant_id" | "thread_id">>;

export interface Notification {
  id: string;
  org_id: string;
  profile_id: string;
  message: string;
  type: NotificationType;
  priority: NotificationPriority;
  read: boolean;
  related_entity_type: string | null;
  related_entity_id: string | null;
  action_url: string | null;
  created_at: string;
}

// --- Phase 3 (Money) ---

export type InvoicePaymentStatus =
  | "draft"
  | "issued"
  | "pending"
  | "overdue"
  | "paid"
  | "partially_paid"
  | "cancelled";
export type XeroSyncStatus = "not_synced" | "synced" | "error";
export type TimesheetStatus = "draft" | "submitted" | "approved" | "paid" | "rejected";
export type ExpenseType = "travel_km" | "travel_toll" | "travel_parking" | "supplies" | "meals" | "other";
export type ExpenseStatus = "pending" | "approved" | "rejected" | "paid";

export interface BillingRate {
  id: string;
  org_id: string;
  ndis_service_code: string;
  ndis_service_name: string;
  hourly_rate: number;
  price_limit: number | null;
  is_active: boolean;
  effective_date: string | null;
  notes: string | null;
}

export type NewBillingRate = Pick<BillingRate, "ndis_service_code" | "ndis_service_name" | "hourly_rate"> &
  Partial<Omit<BillingRate, "id" | "org_id" | "ndis_service_code" | "ndis_service_name" | "hourly_rate">>;

export interface InvoiceLineItem {
  id: string;
  invoice_id: string;
  shift_id: string | null;
  service_code: string | null;
  service_name: string | null;
  date: string | null;
  hours: number | null;
  hourly_rate: number | null;
  amount: number | null;
}

export interface Invoice {
  id: string;
  org_id: string;
  invoice_number: string | null;
  participant_id: string;
  invoice_date: string;
  period_start_date: string;
  period_end_date: string;
  subtotal: number | null;
  tax_amount: number;
  total_amount: number | null;
  payment_status: InvoicePaymentStatus;
  due_date: string | null;
  paid_date: string | null;
  amount_paid: number;
  payment_reference: string | null;
  notes: string | null;
  xero_invoice_id: string | null;
  xero_invoice_number: string | null;
  xero_status: XeroSyncStatus;
  xero_sync_error: string | null;
  xero_approved: boolean;
  created_at: string;
  updated_at: string;
}

export interface Timesheet {
  id: string;
  org_id: string;
  support_worker_id: string;
  period_start_date: string;
  period_end_date: string;
  period_label: string | null;
  shift_count: number;
  total_hours: number;
  hourly_rate: number;
  gross_pay: number;
  billable_total: number;
  margin: number;
  status: TimesheetStatus;
  submitted_by: string | null;
  submitted_date: string | null;
  approved_by: string | null;
  approved_date: string | null;
  manager_signature: string | null;
  verification_notes: string | null;
  rejected_reason: string | null;
  pay_reference: string | null;
  paid_date: string | null;
  notes: string | null;
  created_at: string;
  updated_at: string;
}

export interface TimesheetLineItem {
  id: string;
  timesheet_id: string;
  shift_id: string | null;
  shift_date: string | null;
  support_type: string | null;
  hours: number | null;
  rate_type: string | null;
  ndis_rate: number | null;
  ndis_amount: number | null;
  pay_rate: number | null;
  pay_amount: number | null;
}

export interface ExpenseClaim {
  id: string;
  org_id: string;
  claim_ref: string | null;
  submitter_support_worker_id: string;
  expense_type: ExpenseType;
  description: string;
  amount: number | null;
  kilometres: number | null;
  expense_date: string;
  participant_id: string | null;
  receipt_url: string | null;
  receipt_file_name: string | null;
  status: ExpenseStatus;
  reviewed_by: string | null;
  review_notes: string | null;
  reviewed_date: string | null;
  created_at: string;
  updated_at: string;
}

export type NewExpenseClaim = Pick<
  ExpenseClaim,
  "submitter_support_worker_id" | "expense_type" | "description" | "expense_date"
> &
  Partial<
    Omit<
      ExpenseClaim,
      "id" | "org_id" | "submitter_support_worker_id" | "expense_type" | "description" | "expense_date" | "created_at" | "updated_at"
    >
  >;

// --- Phase 7: Documents (File Repository) ---

export type DocumentType = "form" | "policy" | "procedure" | "evidence" | "other";

export interface OrgDocument {
  id: string;
  org_id: string;
  title: string;
  description: string | null;
  doc_type: DocumentType;
  category: string;
  version: string;
  storage_path: string;
  file_name: string;
  file_size: number | null;
  mime_type: string | null;
  uploaded_by: string | null;
  created_at: string;
  updated_at: string;
}

// --- Care instructions (see 0008_care_instructions.sql) ---

export type InstructionAudience = "all" | "support_worker" | "therapy_assistant";
export type InstructionStatus = "draft" | "published";

export interface CareInstruction {
  id: string;
  org_id: string;
  participant_id: string;
  participant_name: string;
  title: string;
  body: string;
  audience: InstructionAudience;
  status: InstructionStatus;
  version: number;
  review_date: string | null;
  published_at: string | null;
  created_by: string | null;
  created_at: string;
  updated_at: string;
}

export interface CareInstructionAcknowledgement {
  id: string;
  org_id: string;
  instruction_id: string;
  profile_id: string;
  version: number;
  acknowledged_at: string;
}
