import {
  boolean,
  date,
  jsonb,
  numeric,
  pgTable,
  primaryKey,
  text,
  timestamp,
  uuid,
} from "drizzle-orm/pg-core";
import { fundingType, intakeStatus } from "./enums";
import { organisations } from "./organisations";
import { participants } from "./participants";
import { profiles } from "./profiles";
import { supportWorkers } from "./support-workers";

export const clientIntakes = pgTable("client_intakes", {
  id: uuid("id").defaultRandom().primaryKey(),
  orgId: uuid("org_id")
    .notNull()
    .references(() => organisations.id),
  status: intakeStatus("status").notNull().default("enquiry"),
  name: text("name").notNull(),
  preferredName: text("preferred_name"),
  dateOfBirth: date("date_of_birth"),
  gender: text("gender"),
  pronouns: text("pronouns"),
  address: text("address"),
  phone: text("phone"),
  email: text("email"),
  ndisNumber: text("ndis_number"),
  planStartDate: date("plan_start_date"),
  planEndDate: date("plan_end_date"),
  planBudget: numeric("plan_budget"),
  fundingType: fundingType("funding_type"),
  primaryLanguage: text("primary_language"),
  interpreterRequired: text("interpreter_required"),
  culturalBackground: text("cultural_background"),
  atsi: text("atsi"),
  religion: text("religion"),
  primaryContactName: text("primary_contact_name"),
  primaryContactRelationship: text("primary_contact_relationship"),
  primaryContactPhone: text("primary_contact_phone"),
  decisionMakingType: text("decision_making_type"),
  guardianName: text("guardian_name"),
  guardianOrder: text("guardian_order"),
  guardianContact: text("guardian_contact"),
  supportGoals: text("support_goals"),
  requiredServices: text("required_services").array().notNull().default([]),
  primaryDiagnosis: text("primary_diagnosis"),
  secondaryDiagnosis: text("secondary_diagnosis"),
  medicalInformation: text("medical_information"),
  medicationDetails: text("medication_details"),
  knownAllergies: text("known_allergies"),
  gpName: text("gp_name"),
  specialists: text("specialists"),
  healthFund: text("health_fund"),
  communicationMethod: text("communication_method"),
  planManager: text("plan_manager"),
  supportCoordinator: text("support_coordinator"),
  ndisSupportCategories: text("ndis_support_categories"),
  otherProviders: text("other_providers"),
  preferredDaysTimes: text("preferred_days_times"),
  supportLocations: text("support_locations"),
  referralSource: text("referral_source"),
  consentInfoSigned: boolean("consent_info_signed"),
  serviceAgreementSigned: boolean("service_agreement_signed"),
  privacyAgreementSigned: boolean("privacy_agreement_signed"),
  photoConsent: boolean("photo_consent"),
  consentShareInfo: boolean("consent_share_info"),
  intakeStaffName: text("intake_staff_name"),
  intakeStaffPosition: text("intake_staff_position"),
  intakeDate: date("intake_date"),
  assignedToProfileId: uuid("assigned_to_profile_id").references(() => profiles.id),
  notes: text("notes"),
  enquiryDate: date("enquiry_date"),
  // Small, fixed-shape, per-record objects — see the scope note at the top
  // of supabase/migrations/0002_people.sql for why these stay jsonb.
  suitabilityAssessment: jsonb("suitability_assessment"),
  riskScreening: jsonb("risk_screening"),
  consentComplete: boolean("consent_complete").notNull().default(false),
  serviceAgreementComplete: boolean("service_agreement_complete").notNull().default(false),
  risksScreened: boolean("risks_screened").notNull().default(false),
  supportPlanUploaded: boolean("support_plan_uploaded").notNull().default(false),
  workerMatched: boolean("worker_matched").notNull().default(false),
  continuityPlanCreated: boolean("continuity_plan_created").notNull().default(false),
  serviceAgreementUrl: text("service_agreement_url"),
  serviceAgreementFilename: text("service_agreement_filename"),
  serviceAgreementUploadedDate: timestamp("service_agreement_uploaded_date", { withTimezone: true }),
  intakeFormUrl: text("intake_form_url"),
  intakeFormFilename: text("intake_form_filename"),
  intakeFormUploadedDate: timestamp("intake_form_uploaded_date", { withTimezone: true }),
  supportPlanUrl: text("support_plan_url"),
  supportPlanFilename: text("support_plan_filename"),
  supportPlanUploadedDate: timestamp("support_plan_uploaded_date", { withTimezone: true }),
  continuityPlan: jsonb("continuity_plan"),
  participantId: uuid("participant_id").references(() => participants.id),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  createdBy: uuid("created_by").references(() => profiles.id),
});

export const clientIntakeEmergencyContacts = pgTable("client_intake_emergency_contacts", {
  id: uuid("id").defaultRandom().primaryKey(),
  clientIntakeId: uuid("client_intake_id")
    .notNull()
    .references(() => clientIntakes.id, { onDelete: "cascade" }),
  name: text("name").notNull(),
  relationship: text("relationship"),
  phoneDay: text("phone_day"),
  phoneAfterHours: text("phone_after_hours"),
  authorisedDecisions: text("authorised_decisions"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const clientIntakeMatchedWorkers = pgTable(
  "client_intake_matched_workers",
  {
    clientIntakeId: uuid("client_intake_id")
      .notNull()
      .references(() => clientIntakes.id, { onDelete: "cascade" }),
    supportWorkerId: uuid("support_worker_id")
      .notNull()
      .references(() => supportWorkers.id, { onDelete: "cascade" }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [primaryKey({ columns: [table.clientIntakeId, table.supportWorkerId] })]
);
