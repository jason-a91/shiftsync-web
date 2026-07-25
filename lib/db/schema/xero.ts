import { boolean, pgTable, text, timestamp, uuid } from "drizzle-orm/pg-core";
import { xeroConnectionStatus, xeroInvoiceStatus, xeroLineAmountType } from "./enums";
import { organisations } from "./organisations";
import { profiles } from "./profiles";

// Note: the real OAuth tokens are never columns here — they live in
// Supabase Vault, referenced by the *_secret_id columns, and are only
// readable via the get_xero_tokens()/set_xero_tokens() SQL functions
// (service_role only). See supabase/migrations/0004_money.sql.
export const xeroConnections = pgTable("xero_connections", {
  id: uuid("id").defaultRandom().primaryKey(),
  orgId: uuid("org_id")
    .notNull()
    .unique()
    .references(() => organisations.id),
  tenantId: text("tenant_id"),
  tenantName: text("tenant_name"),
  salesAccountCode: text("sales_account_code").notNull().default("200"),
  defaultTaxType: text("default_tax_type").notNull().default("EXEMPTOUTPUT"),
  lineAmountType: xeroLineAmountType("line_amount_type").notNull().default("Exclusive"),
  brandingThemeId: text("branding_theme_id"),
  invoiceStatusDefault: xeroInvoiceStatus("invoice_status_default").notNull().default("DRAFT"),
  autoPushEnabled: boolean("auto_push_enabled").notNull().default(true),
  status: xeroConnectionStatus("status").notNull().default("disconnected"),
  connectedBy: uuid("connected_by").references(() => profiles.id),
  connectedAt: timestamp("connected_at", { withTimezone: true }),
  lastSyncAt: timestamp("last_sync_at", { withTimezone: true }),
  lastSyncStatus: text("last_sync_status"),
  accessTokenSecretId: uuid("access_token_secret_id"),
  refreshTokenSecretId: uuid("refresh_token_secret_id"),
  tokenExpiresAt: timestamp("token_expires_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});
