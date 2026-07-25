import { boolean, integer, pgTable, text, timestamp, uuid } from "drizzle-orm/pg-core";
import { notificationMethod, notificationPriority, notificationType } from "./enums";
import { organisations } from "./organisations";
import { profiles } from "./profiles";
import { shiftAssignments } from "./shifts";

export const notifications = pgTable("notifications", {
  id: uuid("id").defaultRandom().primaryKey(),
  orgId: uuid("org_id")
    .notNull()
    .references(() => organisations.id),
  profileId: uuid("profile_id")
    .notNull()
    .references(() => profiles.id),
  message: text("message").notNull(),
  type: notificationType("type").notNull().default("general"),
  priority: notificationPriority("priority").notNull().default("medium"),
  read: boolean("read").notNull().default(false),
  relatedEntityType: text("related_entity_type"),
  relatedEntityId: uuid("related_entity_id"),
  actionUrl: text("action_url"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const notificationPreferences = pgTable("notification_preferences", {
  id: uuid("id").defaultRandom().primaryKey(),
  orgId: uuid("org_id")
    .notNull()
    .references(() => organisations.id),
  profileId: uuid("profile_id")
    .notNull()
    .unique()
    .references(() => profiles.id),
  shiftRemindersEnabled: boolean("shift_reminders_enabled").notNull().default(true),
  notificationMethod: notificationMethod("notification_method").notNull().default("email"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export const notificationReminderTimes = pgTable("notification_reminder_times", {
  id: uuid("id").defaultRandom().primaryKey(),
  notificationPreferencesId: uuid("notification_preferences_id")
    .notNull()
    .references(() => notificationPreferences.id, { onDelete: "cascade" }),
  minutesBefore: integer("minutes_before").notNull(),
  label: text("label").notNull(),
});

export const notificationRemindersSent = pgTable("notification_reminders_sent", {
  id: uuid("id").defaultRandom().primaryKey(),
  notificationPreferencesId: uuid("notification_preferences_id")
    .notNull()
    .references(() => notificationPreferences.id, { onDelete: "cascade" }),
  shiftAssignmentId: uuid("shift_assignment_id").references(() => shiftAssignments.id),
  reminderMinutes: integer("reminder_minutes"),
  sentAt: timestamp("sent_at", { withTimezone: true }).notNull().defaultNow(),
});
