import { pgTable, text, serial, timestamp, integer } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const leadsTable = pgTable("leads", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  email: text("email"),
  phone: text("phone"),
  channel: text("channel").notNull().default("website"),
  source: text("source").notNull().default("organic"),
  businessType: text("business_type"),
  interestedService: text("interested_service"),
  budget: text("budget"),
  timeline: text("timeline"),
  leadScore: integer("lead_score").notNull().default(0),
  sentiment: text("sentiment").notNull().default("cold"),
  status: text("status").notNull().default("new"),
  notes: text("notes"),
  lastInteractionAt: timestamp("last_interaction_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow().$onUpdate(() => new Date()),
});

export const insertLeadSchema = createInsertSchema(leadsTable).omit({ id: true, createdAt: true, updatedAt: true });
export type InsertLead = z.infer<typeof insertLeadSchema>;
export type Lead = typeof leadsTable.$inferSelect;
