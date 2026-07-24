import {
  type AnyPgColumn,
  boolean,
  date,
  integer,
  pgTable,
  text,
  timestamp,
  uuid,
} from "drizzle-orm/pg-core";
import {
  auState,
  orgStatus,
  participantCountEstimate,
  staffCountEstimate,
  subscriptionPlan,
} from "./enums";
import { profiles } from "./profiles";

export const organisations = pgTable("organisations", {
  id: uuid("id").defaultRandom().primaryKey(),
  name: text("name").notNull(),
  status: orgStatus("status").notNull().default("pending"),
  abn: text("abn"),
  ndisRegistrationNumber: text("ndis_registration_number"),
  contactName: text("contact_name"),
  contactEmail: text("contact_email"),
  contactPhone: text("contact_phone"),
  address: text("address"),
  state: auState("state"),
  website: text("website"),
  logoUrl: text("logo_url"),
  logoPosition: text("logo_position"),
  staffCountEstimate: staffCountEstimate("staff_count_estimate"),
  participantCountEstimate: participantCountEstimate("participant_count_estimate"),
  // Circular reference to profiles (profiles.orgId -> organisations.id) —
  // AnyPgColumn breaks the type-inference cycle; see the note in profiles.ts.
  approvedBy: uuid("approved_by").references((): AnyPgColumn => profiles.id),
  approvedDate: date("approved_date"),
  rejectionReason: text("rejection_reason"),
  notes: text("notes"),
  subscriptionPlan: subscriptionPlan("subscription_plan").notNull().default("trial"),
  trialEndDate: date("trial_end_date"),
  shiftSmsAutomationEnabled: boolean("shift_sms_automation_enabled").notNull().default(true),
  shiftSmsLeadTimeHours: integer("shift_sms_lead_time_hours").notNull().default(24),
  shiftSmsConfirmationTemplate: text("shift_sms_confirmation_template"),
  shiftSmsReminderTemplate: text("shift_sms_reminder_template"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});
