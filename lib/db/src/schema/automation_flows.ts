import { pgTable, text, serial, timestamp, boolean } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const automationFlowsTable = pgTable("automation_flows", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  trigger: text("trigger").notNull(),
  triggerCondition: text("trigger_condition"),
  condition: text("condition"),
  action: text("action").notNull(),
  actionPayload: text("action_payload"),
  isActive: boolean("is_active").notNull().default(true),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow().$onUpdate(() => new Date()),
});

export const insertAutomationFlowSchema = createInsertSchema(automationFlowsTable).omit({ id: true, createdAt: true, updatedAt: true });
export type InsertAutomationFlow = z.infer<typeof insertAutomationFlowSchema>;
export type AutomationFlow = typeof automationFlowsTable.$inferSelect;
