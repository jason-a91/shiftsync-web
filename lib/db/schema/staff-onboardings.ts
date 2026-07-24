import { boolean, date, integer, numeric, pgTable, text, timestamp, uuid } from "drizzle-orm/pg-core";
import {
  employmentType,
  onboardingDocStatus,
  onboardingDocType,
  onboardingStatus,
  trainingAssignmentStatus,
} from "./enums";
import { organisations } from "./organisations";
import { profiles } from "./profiles";
import { supportWorkers } from "./support-workers";

export const staffOnboardings = pgTable("staff_onboardings", {
  id: uuid("id").defaultRandom().primaryKey(),
  orgId: uuid("org_id")
    .notNull()
    .references(() => organisations.id),
  supportWorkerId: uuid("support_worker_id")
    .notNull()
    .unique()
    .references(() => supportWorkers.id, { onDelete: "cascade" }),
  roleTitle: text("role_title"),
  employmentType: employmentType("employment_type"),
  startDate: date("start_date"),
  region: text("region"),
  supervisorProfileId: uuid("supervisor_profile_id").references(() => profiles.id),
  onboardingStatus: onboardingStatus("onboarding_status").notNull().default("not_started"),
  rosterBlocked: boolean("roster_blocked").notNull().default(true),
  rosterApproved: boolean("roster_approved").notNull().default(false),
  rosterApprovedBy: uuid("roster_approved_by").references(() => profiles.id),
  rosterApprovedDate: timestamp("roster_approved_date", { withTimezone: true }),
  supervisorApprovalNotes: text("supervisor_approval_notes"),
  readinessScore: numeric("readiness_score").notNull().default("0"),
  currentStep: integer("current_step").notNull().default(1),
  profileCompleted: boolean("profile_completed").notNull().default(false),
  employmentDetailsCompleted: boolean("employment_details_completed").notNull().default(false),
  screeningCompleted: boolean("screening_completed").notNull().default(false),
  documentsCompleted: boolean("documents_completed").notNull().default(false),
  declarationsCompleted: boolean("declarations_completed").notNull().default(false),
  trainingCompleted: boolean("training_completed").notNull().default(false),
  competencyCompleted: boolean("competency_completed").notNull().default(false),
  roleRequiresMedication: boolean("role_requires_medication").notNull().default(false),
  roleRequiresTransport: boolean("role_requires_transport").notNull().default(false),
  roleRequiresBsp: boolean("role_requires_bsp").notNull().default(false),
  onboardingCompleted: boolean("onboarding_completed").notNull().default(false),
  completionDate: timestamp("completion_date", { withTimezone: true }),
  reminderSentDate: timestamp("reminder_sent_date", { withTimezone: true }),
  notes: text("notes"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  createdBy: uuid("created_by").references(() => profiles.id),
});

export const onboardingRequiredDocuments = pgTable("onboarding_required_documents", {
  id: uuid("id").defaultRandom().primaryKey(),
  staffOnboardingId: uuid("staff_onboarding_id")
    .notNull()
    .references(() => staffOnboardings.id, { onDelete: "cascade" }),
  name: text("name").notNull(),
  type: onboardingDocType("type").notNull().default("other"),
  status: onboardingDocStatus("status").notNull().default("pending"),
  required: boolean("required").notNull().default(true),
  fileUrl: text("file_url"),
  expiryDate: date("expiry_date"),
  uploadedDate: timestamp("uploaded_date", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const onboardingTrainingModules = pgTable("onboarding_training_modules", {
  id: uuid("id").defaultRandom().primaryKey(),
  staffOnboardingId: uuid("staff_onboarding_id")
    .notNull()
    .references(() => staffOnboardings.id, { onDelete: "cascade" }),
  moduleName: text("module_name").notNull(),
  isMandatory: boolean("is_mandatory").notNull().default(true),
  assignedDate: timestamp("assigned_date", { withTimezone: true }),
  status: trainingAssignmentStatus("status").notNull().default("not_started"),
  completedDate: timestamp("completed_date", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});
