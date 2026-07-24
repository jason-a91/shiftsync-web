import { boolean, date, numeric, pgTable, text, timestamp, uuid } from "drizzle-orm/pg-core";
import { workerStatus } from "./enums";
import { organisations } from "./organisations";
import { profiles } from "./profiles";

export const supportWorkers = pgTable("support_workers", {
  id: uuid("id").defaultRandom().primaryKey(),
  orgId: uuid("org_id")
    .notNull()
    .references(() => organisations.id),
  profileId: uuid("profile_id")
    .notNull()
    .unique()
    .references(() => profiles.id),
  name: text("name").notNull(),
  employeeId: text("employee_id"),
  phone: text("phone"),
  address: text("address"),
  employmentStartDate: date("employment_start_date"),
  roleTitle: text("role_title"),
  department: text("department"),
  status: workerStatus("status").notNull().default("available"),
  qualifications: text("qualifications").array().notNull().default([]),
  ndisWorkerScreening: text("ndis_worker_screening").notNull(),
  screeningExpiry: date("screening_expiry"),
  firstAidExpiry: date("first_aid_expiry"),
  inductionCompleted: boolean("induction_completed").notNull().default(false),
  photoUrl: text("photo_url"),
  emergencyContact: text("emergency_contact"),
  notes: text("notes"),
  wwcNumber: text("wwc_number"),
  wwcExpiry: date("wwc_expiry"),
  cprVerified: boolean("cpr_verified").notNull().default(false),
  cprExpiry: date("cpr_expiry"),
  firstAidVerified: boolean("first_aid_verified").notNull().default(false),
  inductionDate: date("induction_date"),
  basePayRate: numeric("base_pay_rate"),
  payLevel: text("pay_level"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  createdBy: uuid("created_by").references(() => profiles.id),
});

export const supportWorkerTraining = pgTable("support_worker_training", {
  id: uuid("id").defaultRandom().primaryKey(),
  supportWorkerId: uuid("support_worker_id")
    .notNull()
    .references(() => supportWorkers.id, { onDelete: "cascade" }),
  name: text("name").notNull(),
  issuer: text("issuer"),
  dateCompleted: date("date_completed"),
  expiryDate: date("expiry_date"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});
