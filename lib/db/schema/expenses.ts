import { date, numeric, pgTable, text, timestamp, uuid } from "drizzle-orm/pg-core";
import { expenseStatus, expenseType } from "./enums";
import { organisations } from "./organisations";
import { participants } from "./participants";
import { profiles } from "./profiles";
import { supportWorkers } from "./support-workers";

export const expenseClaims = pgTable("expense_claims", {
  id: uuid("id").defaultRandom().primaryKey(),
  orgId: uuid("org_id")
    .notNull()
    .references(() => organisations.id),
  claimRef: text("claim_ref"),
  submitterSupportWorkerId: uuid("submitter_support_worker_id")
    .notNull()
    .references(() => supportWorkers.id),
  expenseType: expenseType("expense_type").notNull().default("travel_km"),
  description: text("description").notNull(),
  amount: numeric("amount"),
  kilometres: numeric("kilometres"),
  expenseDate: date("expense_date").notNull(),
  participantId: uuid("participant_id").references(() => participants.id),
  receiptUrl: text("receipt_url"),
  receiptFileName: text("receipt_file_name"),
  status: expenseStatus("status").notNull().default("pending"),
  reviewedBy: uuid("reviewed_by").references(() => profiles.id),
  reviewNotes: text("review_notes"),
  reviewedDate: date("reviewed_date"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});
