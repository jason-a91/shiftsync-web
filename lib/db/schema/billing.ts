import { boolean, date, numeric, pgTable, text, timestamp, uuid } from "drizzle-orm/pg-core";
import { invoicePaymentStatus, xeroSyncStatus } from "./enums";
import { organisations } from "./organisations";
import { participants } from "./participants";
import { profiles } from "./profiles";
import { shiftAssignments } from "./shifts";

export const billingRates = pgTable("billing_rates", {
  id: uuid("id").defaultRandom().primaryKey(),
  orgId: uuid("org_id")
    .notNull()
    .references(() => organisations.id),
  ndisServiceCode: text("ndis_service_code").notNull(),
  ndisServiceName: text("ndis_service_name").notNull(),
  hourlyRate: numeric("hourly_rate").notNull(),
  priceLimit: numeric("price_limit"),
  isActive: boolean("is_active").notNull().default(true),
  effectiveDate: date("effective_date"),
  notes: text("notes"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export const invoices = pgTable("invoices", {
  id: uuid("id").defaultRandom().primaryKey(),
  orgId: uuid("org_id")
    .notNull()
    .references(() => organisations.id),
  invoiceNumber: text("invoice_number"),
  participantId: uuid("participant_id")
    .notNull()
    .references(() => participants.id),
  invoiceDate: date("invoice_date").notNull(),
  periodStartDate: date("period_start_date").notNull(),
  periodEndDate: date("period_end_date").notNull(),
  subtotal: numeric("subtotal"),
  taxAmount: numeric("tax_amount").notNull().default("0"),
  totalAmount: numeric("total_amount"),
  paymentStatus: invoicePaymentStatus("payment_status").notNull().default("draft"),
  dueDate: date("due_date"),
  paidDate: date("paid_date"),
  amountPaid: numeric("amount_paid").notNull().default("0"),
  paymentReference: text("payment_reference"),
  notes: text("notes"),
  generatedBy: uuid("generated_by").references(() => profiles.id),
  xeroInvoiceId: text("xero_invoice_id"),
  xeroInvoiceNumber: text("xero_invoice_number"),
  xeroStatus: xeroSyncStatus("xero_status").notNull().default("not_synced"),
  xeroSyncError: text("xero_sync_error"),
  xeroApproved: boolean("xero_approved").notNull().default(false),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export const invoiceLineItems = pgTable("invoice_line_items", {
  id: uuid("id").defaultRandom().primaryKey(),
  invoiceId: uuid("invoice_id")
    .notNull()
    .references(() => invoices.id, { onDelete: "cascade" }),
  shiftId: uuid("shift_id").references(() => shiftAssignments.id),
  serviceCode: text("service_code"),
  serviceName: text("service_name"),
  date: date("date"),
  hours: numeric("hours"),
  hourlyRate: numeric("hourly_rate"),
  amount: numeric("amount"),
});
