import { pgTable, text, timestamp, uuid } from "drizzle-orm/pg-core";
import { userRole } from "./enums";
import { organisations } from "./organisations";
import { profiles } from "./profiles";

// Server-written only (service role). The handle_new_user trigger consumes a
// row when an auth user created through the admin invite API signs up. See
// supabase/migrations/0009_tenant_isolation_hardening.sql.
export const invitations = pgTable("invitations", {
  id: uuid("id").defaultRandom().primaryKey(),
  orgId: uuid("org_id")
    .notNull()
    .references(() => organisations.id, { onDelete: "cascade" }),
  email: text("email").notNull(),
  role: userRole("role").notNull(),
  invitedBy: uuid("invited_by").references(() => profiles.id, { onDelete: "set null" }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  expiresAt: timestamp("expires_at", { withTimezone: true }).notNull().defaultNow(),
  usedAt: timestamp("used_at", { withTimezone: true }),
});
