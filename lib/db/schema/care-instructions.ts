import { date, integer, pgEnum, pgTable, text, timestamp, unique, uuid } from "drizzle-orm/pg-core";
import { organisations } from "./organisations";
import { participants } from "./participants";
import { profiles } from "./profiles";

// Mirrors 0008_care_instructions.sql, which is the source of truth.
export const instructionAudience = pgEnum("instruction_audience", ["all", "support_worker", "therapy_assistant"]);
export const instructionStatus = pgEnum("instruction_status", ["draft", "published"]);

export const careInstructions = pgTable("care_instructions", {
  id: uuid("id").defaultRandom().primaryKey(),
  orgId: uuid("org_id")
    .notNull()
    .references(() => organisations.id),
  participantId: uuid("participant_id")
    .notNull()
    .references(() => participants.id, { onDelete: "cascade" }),
  participantName: text("participant_name").notNull().default(""),
  title: text("title").notNull(),
  body: text("body").notNull().default(""),
  audience: instructionAudience("audience").notNull().default("all"),
  status: instructionStatus("status").notNull().default("draft"),
  version: integer("version").notNull().default(1),
  reviewDate: date("review_date"),
  publishedAt: timestamp("published_at", { withTimezone: true }),
  createdBy: uuid("created_by").references(() => profiles.id),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export const careInstructionAcknowledgements = pgTable(
  "care_instruction_acknowledgements",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    orgId: uuid("org_id")
      .notNull()
      .references(() => organisations.id),
    instructionId: uuid("instruction_id")
      .notNull()
      .references(() => careInstructions.id, { onDelete: "cascade" }),
    profileId: uuid("profile_id")
      .notNull()
      .references(() => profiles.id, { onDelete: "cascade" }),
    version: integer("version").notNull(),
    acknowledgedAt: timestamp("acknowledged_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [unique().on(table.instructionId, table.profileId, table.version)]
);
