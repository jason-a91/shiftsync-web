import { date, integer, numeric, pgTable, text, time, timestamp, uuid } from "drizzle-orm/pg-core";
import { timesheetStatus } from "./enums";
import { organisations } from "./organisations";
import { profiles } from "./profiles";
import { shiftAssignments } from "./shifts";
import { supportWorkers } from "./support-workers";

export const timesheets = pgTable("timesheets", {
  id: uuid("id").defaultRandom().primaryKey(),
  orgId: uuid("org_id")
    .notNull()
    .references(() => organisations.id),
  supportWorkerId: uuid("support_worker_id")
    .notNull()
    .references(() => supportWorkers.id),
  periodStartDate: date("period_start_date").notNull(),
  periodEndDate: date("period_end_date").notNull(),
  periodLabel: text("period_label"),
  shiftCount: integer("shift_count").notNull().default(0),
  totalHours: numeric("total_hours").notNull().default("0"),
  hourlyRate: numeric("hourly_rate").notNull().default("0"),
  grossPay: numeric("gross_pay").notNull().default("0"),
  billableTotal: numeric("billable_total").notNull().default("0"),
  margin: numeric("margin").notNull().default("0"),
  status: timesheetStatus("status").notNull().default("draft"),
  submittedBy: uuid("submitted_by").references(() => profiles.id),
  submittedDate: timestamp("submitted_date", { withTimezone: true }),
  approvedBy: uuid("approved_by").references(() => profiles.id),
  approvedDate: date("approved_date"),
  managerSignature: text("manager_signature"),
  verificationNotes: text("verification_notes"),
  rejectedReason: text("rejected_reason"),
  payReference: text("pay_reference"),
  paidDate: date("paid_date"),
  notes: text("notes"),
  createdBy: uuid("created_by").references(() => profiles.id),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export const timesheetLineItems = pgTable("timesheet_line_items", {
  id: uuid("id").defaultRandom().primaryKey(),
  timesheetId: uuid("timesheet_id")
    .notNull()
    .references(() => timesheets.id, { onDelete: "cascade" }),
  shiftId: uuid("shift_id").references(() => shiftAssignments.id),
  shiftDate: date("shift_date"),
  supportType: text("support_type"),
  startTime: time("start_time"),
  endTime: time("end_time"),
  actualStart: timestamp("actual_start", { withTimezone: true }),
  actualEnd: timestamp("actual_end", { withTimezone: true }),
  hours: numeric("hours"),
  rateType: text("rate_type"),
  ndisRate: numeric("ndis_rate"),
  ndisAmount: numeric("ndis_amount"),
  payRate: numeric("pay_rate"),
  payAmount: numeric("pay_amount"),
});

export const timesheetStatusHistory = pgTable("timesheet_status_history", {
  id: uuid("id").defaultRandom().primaryKey(),
  timesheetId: uuid("timesheet_id")
    .notNull()
    .references(() => timesheets.id, { onDelete: "cascade" }),
  status: text("status").notNull(),
  action: text("action"),
  changedBy: uuid("changed_by").references(() => profiles.id),
  changedDate: timestamp("changed_date", { withTimezone: true }).notNull().defaultNow(),
  signature: text("signature"),
  notes: text("notes"),
});
