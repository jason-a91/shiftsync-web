import { boolean, pgTable, text, timestamp, uuid } from "drizzle-orm/pg-core";
import { messagePriority } from "./enums";
import { organisations } from "./organisations";
import { participants } from "./participants";
import { profiles } from "./profiles";

export const messages = pgTable("messages", {
  id: uuid("id").defaultRandom().primaryKey(),
  orgId: uuid("org_id")
    .notNull()
    .references(() => organisations.id),
  senderProfileId: uuid("sender_profile_id")
    .notNull()
    .references(() => profiles.id),
  recipientProfileId: uuid("recipient_profile_id")
    .notNull()
    .references(() => profiles.id),
  subject: text("subject").notNull(),
  content: text("content").notNull(),
  isRead: boolean("is_read").notNull().default(false),
  readAt: timestamp("read_at", { withTimezone: true }),
  participantId: uuid("participant_id").references(() => participants.id),
  priority: messagePriority("priority").notNull().default("normal"),
  threadId: uuid("thread_id").notNull().defaultRandom(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});
