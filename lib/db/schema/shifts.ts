import {
  boolean,
  date,
  integer,
  numeric,
  pgTable,
  text,
  time,
  timestamp,
  uuid,
} from "drizzle-orm/pg-core";
import {
  availabilityEntryType,
  availabilityStatus,
  coverRequestType,
  leaveReason,
  recurrencePattern,
  requestStatus,
  shiftStatus,
  smsLogStatus,
  smsLogType,
  smsRecipientSource,
} from "./enums";
import { organisations } from "./organisations";
import { participants } from "./participants";
import { profiles } from "./profiles";
import { supportWorkers } from "./support-workers";

export const shiftAssignments = pgTable("shift_assignments", {
  id: uuid("id").defaultRandom().primaryKey(),
  orgId: uuid("org_id")
    .notNull()
    .references(() => organisations.id),
  participantId: uuid("participant_id")
    .notNull()
    .references(() => participants.id),
  supportWorkerId: uuid("support_worker_id")
    .notNull()
    .references(() => supportWorkers.id),
  backupSupportWorkerId: uuid("backup_support_worker_id").references(() => supportWorkers.id),
  shiftDate: date("shift_date").notNull(),
  startTime: time("start_time").notNull(),
  endTime: time("end_time").notNull(),
  location: text("location"),
  supportType: text("support_type").notNull(),
  serviceType: text("service_type"),
  fundingLineItem: text("funding_line_item"),
  requiredSkills: text("required_skills").array().notNull().default([]),
  participantPreferences: text("participant_preferences"),
  notes: text("notes"),
  recurrencePattern: recurrencePattern("recurrence_pattern").notNull().default("once"),
  recurrenceEndDate: date("recurrence_end_date"),
  status: shiftStatus("status").notNull().default("draft"),
  actualStart: timestamp("actual_start", { withTimezone: true }),
  actualEnd: timestamp("actual_end", { withTimezone: true }),
  checkInLocation: text("check_in_location"),
  checkOutLocation: text("check_out_location"),
  shiftNotes: text("shift_notes"),
  shiftNotesSubmitted: boolean("shift_notes_submitted").notNull().default(false),
  shiftNotesSubmittedDate: timestamp("shift_notes_submitted_date", { withTimezone: true }),
  notesApprovedBy: uuid("notes_approved_by").references(() => profiles.id),
  notesApprovedDate: timestamp("notes_approved_date", { withTimezone: true }),
  hoursWorked: numeric("hours_worked"),
  isCriticalSupport: boolean("is_critical_support").notNull().default(false),
  backupRequired: boolean("backup_required").notNull().default(false),
  continuityRiskFlagged: boolean("continuity_risk_flagged").notNull().default(false),
  publishedBy: uuid("published_by").references(() => profiles.id),
  publishedDate: timestamp("published_date", { withTimezone: true }),
  participantApproved: boolean("participant_approved").notNull().default(false),
  participantApprovalDate: date("participant_approval_date"),
  billingApproved: boolean("billing_approved").notNull().default(false),
  billingApprovedDate: date("billing_approved_date"),
  billingApprovedBy: uuid("billing_approved_by").references(() => profiles.id),
  billingInvoiced: boolean("billing_invoiced").notNull().default(false),
  billingInvoiceDate: date("billing_invoice_date"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  createdBy: uuid("created_by").references(() => profiles.id),
});

export const shiftReminderLog = pgTable("shift_reminder_log", {
  id: uuid("id").defaultRandom().primaryKey(),
  shiftAssignmentId: uuid("shift_assignment_id")
    .notNull()
    .references(() => shiftAssignments.id, { onDelete: "cascade" }),
  type: smsLogType("type").notNull(),
  recipient: text("recipient"),
  recipientSource: smsRecipientSource("recipient_source").notNull().default("none"),
  templateUsed: text("template_used"),
  message: text("message"),
  status: smsLogStatus("status").notNull(),
  reason: text("reason"),
  error: text("error"),
  sentAt: timestamp("sent_at", { withTimezone: true }).notNull().defaultNow(),
});

export const shiftSwapRequests = pgTable("shift_swap_requests", {
  id: uuid("id").defaultRandom().primaryKey(),
  orgId: uuid("org_id")
    .notNull()
    .references(() => organisations.id),
  requesterSupportWorkerId: uuid("requester_support_worker_id")
    .notNull()
    .references(() => supportWorkers.id),
  requesterShiftId: uuid("requester_shift_id")
    .notNull()
    .references(() => shiftAssignments.id),
  targetSupportWorkerId: uuid("target_support_worker_id")
    .notNull()
    .references(() => supportWorkers.id),
  targetShiftId: uuid("target_shift_id").references(() => shiftAssignments.id),
  message: text("message"),
  status: requestStatus("status").notNull().default("pending"),
  respondedAt: timestamp("responded_at", { withTimezone: true }),
  responseNote: text("response_note"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export const shiftCoverRequests = pgTable("shift_cover_requests", {
  id: uuid("id").defaultRandom().primaryKey(),
  orgId: uuid("org_id")
    .notNull()
    .references(() => organisations.id),
  shiftId: uuid("shift_id")
    .notNull()
    .references(() => shiftAssignments.id),
  requesterSupportWorkerId: uuid("requester_support_worker_id")
    .notNull()
    .references(() => supportWorkers.id),
  requestType: coverRequestType("request_type").notNull().default("cover"),
  targetSupportWorkerId: uuid("target_support_worker_id").references(() => supportWorkers.id),
  swapShiftId: uuid("swap_shift_id").references(() => shiftAssignments.id),
  message: text("message"),
  status: requestStatus("status").notNull().default("pending"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export const staffAvailability = pgTable("staff_availability", {
  id: uuid("id").defaultRandom().primaryKey(),
  orgId: uuid("org_id")
    .notNull()
    .references(() => organisations.id),
  supportWorkerId: uuid("support_worker_id")
    .notNull()
    .references(() => supportWorkers.id),
  entryType: availabilityEntryType("entry_type").notNull().default("recurring"),
  recurringDays: integer("recurring_days").array().notNull().default([]),
  startTime: time("start_time"),
  endTime: time("end_time"),
  status: availabilityStatus("status").notNull().default("available"),
  leaveStartDate: date("leave_start_date"),
  leaveEndDate: date("leave_end_date"),
  leaveReason: leaveReason("leave_reason").default("annual_leave"),
  notes: text("notes"),
  isActive: boolean("is_active").notNull().default(true),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});
