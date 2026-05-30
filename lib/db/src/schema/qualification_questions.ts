import { pgTable, text, serial, timestamp, boolean, integer } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const qualificationQuestionsTable = pgTable("qualification_questions", {
  id: serial("id").primaryKey(),
  question: text("question").notNull(),
  fieldType: text("field_type").notNull().default("text"),
  fieldKey: text("field_key").notNull(),
  options: text("options"),
  isRequired: boolean("is_required").notNull().default(true),
  order: integer("order").notNull().default(0),
  isActive: boolean("is_active").notNull().default(true),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const insertQualificationQuestionSchema = createInsertSchema(qualificationQuestionsTable).omit({ id: true, createdAt: true });
export type InsertQualificationQuestion = z.infer<typeof insertQualificationQuestionSchema>;
export type QualificationQuestion = typeof qualificationQuestionsTable.$inferSelect;
