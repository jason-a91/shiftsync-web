import { pgSchema, uuid } from "drizzle-orm/pg-core";

export const authSchema = pgSchema("auth");

// Shim for Supabase's managed auth.users table — used only so our tables
// can declare a typed FK to it. Never created/altered by our migrations.
export const authUsers = authSchema.table("users", {
  id: uuid("id").primaryKey(),
});
