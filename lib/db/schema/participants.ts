import {
  boolean,
  date,
  numeric,
  pgTable,
  primaryKey,
  text,
  timestamp,
  uuid,
} from "drizzle-orm/pg-core";
import { organisations } from "./organisations";
import { profiles } from "./profiles";

export const participants = pgTable("participants", {
  id: uuid("id").defaultRandom().primaryKey(),
  orgId: uuid("org_id")
    .notNull()
    .references(() => organisations.id),
  profileId: uuid("profile_id").references(() => profiles.id),
  name: text("name").notNull(),
  ndisNumber: text("ndis_number").notNull(),
  dateOfBirth: date("date_of_birth"),
  address: text("address"),
  phone: text("phone"),
  email: text("email"),
  emergencyContactName: text("emergency_contact_name"),
  emergencyContactPhone: text("emergency_contact_phone"),
  emergencyContactRelationship: text("emergency_contact_relationship"),
  planStartDate: date("plan_start_date"),
  planEndDate: date("plan_end_date"),
  planBudget: numeric("plan_budget"),
  supportGoals: text("support_goals"),
  riskAssessment: text("risk_assessment"),
  primaryDiagnosis: text("primary_diagnosis"),
  secondaryDiagnosis: text("secondary_diagnosis"),
  mobility: text("mobility"),
  medicalInformation: text("medical_information"),
  medicationDetails: text("medication_details"),
  communicationPreferences: text("communication_preferences"),
  culturalConsiderations: text("cultural_considerations"),
  photoUrl: text("photo_url"),
  consentObtained: boolean("consent_obtained").notNull().default(false),
  isActive: boolean("is_active").notNull().default(true),
  ndisServices: text("ndis_services").array().notNull().default([]),
  notes: text("notes"),
  slackChannel: text("slack_channel"),
  slackChannelId: text("slack_channel_id"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  createdBy: uuid("created_by").references(() => profiles.id),
});

export const participantStaffAccess = pgTable(
  "participant_staff_access",
  {
    participantId: uuid("participant_id")
      .notNull()
      .references(() => participants.id, { onDelete: "cascade" }),
    profileId: uuid("profile_id")
      .notNull()
      .references(() => profiles.id, { onDelete: "cascade" }),
    // Denormalized from participants.org_id by a trigger (see
    // 0005_fix_participant_staff_access_rls.sql) — its own SELECT policy
    // needs this to avoid querying participants directly, which caused
    // RLS infinite recursion (participants' policy queries this table, and
    // this table's original policy queried participants right back).
    orgId: uuid("org_id")
      .notNull()
      .references(() => organisations.id),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [primaryKey({ columns: [table.participantId, table.profileId] })]
);
