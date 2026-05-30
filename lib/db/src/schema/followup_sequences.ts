import { pgTable, text, serial, timestamp, boolean, integer } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const followupSequencesTable = pgTable("followup_sequences", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  triggerCondition: text("trigger_condition").notNull(),
  isActive: boolean("is_active").notNull().default(true),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow().$onUpdate(() => new Date()),
});

export const followupStepsTable = pgTable("followup_steps", {
  id: serial("id").primaryKey(),
  sequenceId: integer("sequence_id").notNull(),
  stepOrder: integer("step_order").notNull().default(1),
  delayDays: integer("delay_days").notNull().default(1),
  messageContent: text("message_content").notNull(),
  isAiPersonalized: boolean("is_ai_personalized").notNull().default(false),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const insertFollowupSequenceSchema = createInsertSchema(followupSequencesTable).omit({ id: true, createdAt: true, updatedAt: true });
export type InsertFollowupSequence = z.infer<typeof insertFollowupSequenceSchema>;
export type FollowupSequence = typeof followupSequencesTable.$inferSelect;

export const insertFollowupStepSchema = createInsertSchema(followupStepsTable).omit({ id: true, createdAt: true });
export type InsertFollowupStep = z.infer<typeof insertFollowupStepSchema>;
export type FollowupStep = typeof followupStepsTable.$inferSelect;
