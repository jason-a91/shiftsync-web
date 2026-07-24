import { pgEnum } from "drizzle-orm/pg-core";

// Keep in sync with `create type user_role`/`create type org_status`
// in supabase/migrations/0001_foundation.sql — that SQL file is the
// source of truth applied to the database; this mirrors it for typed queries.
export const userRole = pgEnum("user_role", [
  "super_admin",
  "admin",
  "coordinator",
  "staff",
  "participant",
]);

export const orgStatus = pgEnum("org_status", ["pending", "approved", "rejected"]);
