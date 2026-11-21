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

// --- Phase 2 (Daily ops) — see 0003_daily_ops.sql ---

export const recurrencePattern = pgEnum("recurrence_pattern", [
  "once",
  "daily",
  "weekly",
  "fortnightly",
  "monthly",
]);
export const shiftStatus = pgEnum("shift_status", [
  "draft",
  "published",
  "offered",
  "accepted",
  "confirmed",
  "checked_in",
  "checked_out",
  "notes_submitted",
  "manager_reviewed",
  "payroll_ready",
  "completed",
  "cancelled",
]);
export const smsLogType = pgEnum("sms_log_type", ["confirmation", "reminder"]);
export const smsRecipientSource = pgEnum("sms_recipient_source", [
  "participant",
  "emergency_contact",
  "none",
]);
export const smsLogStatus = pgEnum("sms_log_status", ["sent", "failed", "skipped"]);

export const requestStatus = pgEnum("request_status", ["pending", "accepted", "declined", "cancelled"]);
export const coverRequestType = pgEnum("cover_request_type", ["cover", "swap"]);

export const availabilityEntryType = pgEnum("availability_entry_type", ["recurring", "leave"]);
export const availabilityStatus = pgEnum("availability_status", [
  "available",
  "unavailable",
  "preferred",
]);
export const leaveReason = pgEnum("leave_reason", [
  "annual_leave",
  "sick_leave",
  "personal",
  "training",
  "other",
]);

export const sessionStatus = pgEnum("session_status", [
  "scheduled",
  "in_progress",
  "completed",
  "cancelled",
]);
export const sessionApprovalStatus = pgEnum("session_approval_status", [
  "pending_approval",
  "approved",
  "rejected",
  "participant_confirmed",
  "participant_disputed",
]);
export const noteTemplate = pgEnum("note_template", ["core", "soap", "recovery"]);
export const participantMood = pgEnum("participant_mood", [
  "positive",
  "neutral",
  "negative",
  "anxious",
  "excited",
]);

export const taskPriority = pgEnum("task_priority", ["low", "medium", "high", "urgent"]);
export const taskStatus = pgEnum("task_status", ["pending", "in_progress", "completed", "cancelled"]);

export const messagePriority = pgEnum("message_priority", ["normal", "high", "urgent"]);

export const notificationType = pgEnum("notification_type", [
  "compliance_expiry",
  "shift_assigned",
  "incident_reminder",
  "document_expiring",
  "general",
]);
export const notificationPriority = pgEnum("notification_priority", ["low", "medium", "high", "critical"]);
export const notificationMethod = pgEnum("notification_method", ["email", "push", "both"]);

// --- Phase 3 (Money) — see 0004_money.sql ---

export const invoicePaymentStatus = pgEnum("invoice_payment_status", [
  "draft",
  "issued",
  "pending",
  "overdue",
  "paid",
  "partially_paid",
  "cancelled",
]);
export const xeroSyncStatus = pgEnum("xero_sync_status", ["not_synced", "synced", "error"]);
export const timesheetStatus = pgEnum("timesheet_status", [
  "draft",
  "submitted",
  "approved",
  "paid",
  "rejected",
]);
export const expenseType = pgEnum("expense_type", [
  "travel_km",
  "travel_toll",
  "travel_parking",
  "supplies",
  "meals",
  "other",
]);
export const expenseStatus = pgEnum("expense_status", ["pending", "approved", "rejected", "paid"]);
export const xeroConnectionStatus = pgEnum("xero_connection_status", [
  "connected",
  "disconnected",
  "error",
]);
export const xeroLineAmountType = pgEnum("xero_line_amount_type", ["Exclusive", "Inclusive", "NoTax"]);
export const xeroInvoiceStatus = pgEnum("xero_invoice_status", ["DRAFT", "SUBMITTED", "AUTHORISED"]);

// --- Phase 7 (Organisation documents) — see 0007_documents.sql ---

export const documentType = pgEnum("document_type", ["form", "policy", "procedure", "evidence", "other"]);
