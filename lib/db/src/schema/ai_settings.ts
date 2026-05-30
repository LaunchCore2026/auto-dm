import { pgTable, text, serial, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const aiSettingsTable = pgTable("ai_settings", {
  id: serial("id").primaryKey(),
  botName: text("bot_name").notNull().default("LaunchCore AI"),
  toneOfVoice: text("tone_of_voice").notNull().default("professional"),
  businessDescription: text("business_description").notNull().default(""),
  servicesOffered: text("services_offered").notNull().default(""),
  faqKnowledgeBase: text("faq_knowledge_base"),
  bookingLink: text("booking_link"),
  fallbackMessage: text("fallback_message").notNull().default("I'll have a human team member follow up with you shortly."),
  humanHandoffRules: text("human_handoff_rules"),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow().$onUpdate(() => new Date()),
});

export const insertAiSettingsSchema = createInsertSchema(aiSettingsTable).omit({ id: true, updatedAt: true });
export type InsertAiSettings = z.infer<typeof insertAiSettingsSchema>;
export type AiSettings = typeof aiSettingsTable.$inferSelect;
