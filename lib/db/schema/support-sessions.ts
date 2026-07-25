import { boolean, date, numeric, pgTable, text, timestamp, uuid } from "drizzle-orm/pg-core";
import { noteTemplate, participantMood, sessionApprovalStatus, sessionStatus } from "./enums";
import { organisations } from "./organisations";
import { participants } from "./participants";
import { profiles } from "./profiles";
import { shiftAssignments } from "./shifts";
import { supportWorkers } from "./support-workers";

export const supportSessions = pgTable("support_sessions", {
  id: uuid("id").defaultRandom().primaryKey(),
  orgId: uuid("org_id")
    .notNull()
    .references(() => organisations.id),
  participantId: uuid("participant_id")
    .notNull()
    .references(() => participants.id),
  shiftAssignmentId: uuid("shift_assignment_id").references(() => shiftAssignments.id),
  supportWorkerId: uuid("support_worker_id")
    .notNull()
    .references(() => supportWorkers.id),
  serviceDate: date("service_date"),
  scheduledStart: timestamp("scheduled_start", { withTimezone: true }).notNull(),
  scheduledEnd: timestamp("scheduled_end", { withTimezone: true }),
  actualStart: timestamp("actual_start", { withTimezone: true }),
  actualEnd: timestamp("actual_end", { withTimezone: true }),
  hoursOfSupport: numeric("hours_of_support"),
  checkInLatitude: numeric("check_in_latitude"),
  checkInLongitude: numeric("check_in_longitude"),
  checkInLocationAccuracy: numeric("check_in_location_accuracy"),
  checkoutLatitude: numeric("checkout_latitude"),
  checkoutLongitude: numeric("checkout_longitude"),
  checkoutLocationAccuracy: numeric("checkout_location_accuracy"),
  status: sessionStatus("status").notNull().default("scheduled"),
  approvalStatus: sessionApprovalStatus("approval_status").notNull().default("pending_approval"),
  adminRejectionReason: text("admin_rejection_reason"),
  adminApprovedBy: uuid("admin_approved_by").references(() => profiles.id),
  adminApprovedDate: timestamp("admin_approved_date", { withTimezone: true }),
  participantConfirmedDate: timestamp("participant_confirmed_date", { withTimezone: true }),
  participantDisputeReason: text("participant_dispute_reason"),
  confirmationEmailSent: boolean("confirmation_email_sent").notNull().default(false),
  ndisServiceCode: text("ndis_service_code"),
  ndisServiceName: text("ndis_service_name"),
  noteTemplate: noteTemplate("note_template").notNull().default("core"),
  supportProvided: text("support_provided"),
  goalsAddressed: text("goals_addressed"),
  participantMood: participantMood("participant_mood"),
  progressNotes: text("progress_notes"),
  incidentsReported: boolean("incidents_reported").notNull().default(false),
  medicationAdministered: boolean("medication_administered").notNull().default(false),
  medicationNotes: text("medication_notes"),
  participantFeedback: text("participant_feedback"),
  location: text("location"),
  nextSessionNotes: text("next_session_notes"),
  participantSignature: text("participant_signature"),
  soapSubjective: text("soap_subjective"),
  soapObjective: text("soap_objective"),
  soapAssessment: text("soap_assessment"),
  soapPlan: text("soap_plan"),
  recoveryGoals: text("recovery_goals"),
  recoveryActivities: text("recovery_activities"),
  recoveryOutcomes: text("recovery_outcomes"),
  recoveryChallenges: text("recovery_challenges"),
  recoveryNextSteps: text("recovery_next_steps"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});
