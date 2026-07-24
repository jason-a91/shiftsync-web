import { type AnyPgColumn, pgTable, text, timestamp, uuid } from "drizzle-orm/pg-core";
import { authUsers } from "./auth";
import { userRole } from "./enums";
import { organisations } from "./organisations";

export const profiles = pgTable("profiles", {
  id: uuid("id")
    .primaryKey()
    .references(() => authUsers.id, { onDelete: "cascade" }),
  // Explicit AnyPgColumn return type breaks the organisations<->profiles
  // circular type-inference cycle (TS can't otherwise resolve two tables
  // whose column types depend on each other).
  orgId: uuid("org_id").references((): AnyPgColumn => organisations.id),
  role: userRole("role").notNull().default("participant"),
  email: text("email").notNull(),
  fullName: text("full_name"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});
