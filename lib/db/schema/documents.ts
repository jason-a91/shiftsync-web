import { bigint, pgTable, text, timestamp, uuid } from "drizzle-orm/pg-core";
import { documentType } from "./enums";
import { organisations } from "./organisations";
import { profiles } from "./profiles";

export const documents = pgTable("documents", {
  id: uuid("id").defaultRandom().primaryKey(),
  orgId: uuid("org_id")
    .notNull()
    .references(() => organisations.id),
  title: text("title").notNull(),
  description: text("description"),
  docType: documentType("doc_type").notNull().default("other"),
  category: text("category").notNull().default("General"),
  version: text("version").notNull().default("1.0"),
  storagePath: text("storage_path").notNull(),
  fileName: text("file_name").notNull(),
  fileSize: bigint("file_size", { mode: "number" }),
  mimeType: text("mime_type"),
  uploadedBy: uuid("uploaded_by").references(() => profiles.id),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});
