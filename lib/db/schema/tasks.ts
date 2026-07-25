import { boolean, date, integer, pgTable, text, timestamp, uuid } from "drizzle-orm/pg-core";
import { taskPriority, taskStatus } from "./enums";
import { organisations } from "./organisations";
import { participants } from "./participants";
import { profiles } from "./profiles";
import { supportWorkers } from "./support-workers";

export const tasks = pgTable("tasks", {
  id: uuid("id").defaultRandom().primaryKey(),
  orgId: uuid("org_id")
    .notNull()
    .references(() => organisations.id),
  title: text("title").notNull(),
  description: text("description"),
  participantId: uuid("participant_id").references(() => participants.id),
  assignedToSupportWorkerId: uuid("assigned_to_support_worker_id")
    .notNull()
    .references(() => supportWorkers.id),
  assignedByProfileId: uuid("assigned_by_profile_id").references(() => profiles.id),
  dueDate: date("due_date"),
  priority: taskPriority("priority").notNull().default("medium"),
  status: taskStatus("status").notNull().default("pending"),
  notes: text("notes"),
  reminderSentAt: timestamp("reminder_sent_at", { withTimezone: true }),
  escalatedAt: timestamp("escalated_at", { withTimezone: true }),
  escalated: boolean("escalated").notNull().default(false),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export const taskSubtasks = pgTable("task_subtasks", {
  id: uuid("id").defaultRandom().primaryKey(),
  taskId: uuid("task_id")
    .notNull()
    .references(() => tasks.id, { onDelete: "cascade" }),
  title: text("title").notNull(),
  completed: boolean("completed").notNull().default(false),
  position: integer("position").notNull().default(0),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});
