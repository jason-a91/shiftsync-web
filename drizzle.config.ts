import { defineConfig } from "drizzle-kit";

// Note: the source of truth for the actual database schema is the
// hand-authored SQL in supabase/migrations/*.sql (needed for RLS policies
// and Postgres functions drizzle-kit doesn't model). This config exists so
// drizzle-kit can type-check/introspect against the schema files in
// lib/db/schema — it is not used to generate or apply migrations here.
export default defineConfig({
  schema: "./lib/db/schema/index.ts",
  dialect: "postgresql",
  dbCredentials: {
    url: process.env.DATABASE_URL ?? "",
  },
  out: "./drizzle",
});
