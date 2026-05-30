import { Router } from "express";
import { db } from "@workspace/db";
import { qualificationQuestionsTable } from "@workspace/db";
import { eq, asc } from "drizzle-orm";
import {
  CreateQualificationQuestionBody,
  UpdateQualificationQuestionBody,
} from "@workspace/api-zod";

const router = Router();

router.get("/", async (req, res) => {
  try {
    const questions = await db
      .select()
      .from(qualificationQuestionsTable)
      .orderBy(asc(qualificationQuestionsTable.order));
    res.json(questions);
  } catch (err) {
    req.log.error({ err }, "Failed to list qualification questions");
    res.status(500).json({ error: "Internal server error" });
  }
});

router.post("/", async (req, res) => {
  try {
    const body = CreateQualificationQuestionBody.parse(req.body);
    const [question] = await db.insert(qualificationQuestionsTable).values(body).returning();
    res.status(201).json(question);
  } catch (err) {
    req.log.error({ err }, "Failed to create qualification question");
    res.status(400).json({ error: "Invalid request" });
  }
});

router.patch("/:id", async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    const body = UpdateQualificationQuestionBody.parse(req.body);
    const [updated] = await db
      .update(qualificationQuestionsTable)
      .set(body)
      .where(eq(qualificationQuestionsTable.id, id))
      .returning();
    if (!updated) return res.status(404).json({ error: "Not found" });
    res.json(updated);
  } catch (err) {
    req.log.error({ err }, "Failed to update qualification question");
    res.status(400).json({ error: "Invalid request" });
  }
});

router.delete("/:id", async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    await db.delete(qualificationQuestionsTable).where(eq(qualificationQuestionsTable.id, id));
    res.status(204).send();
  } catch (err) {
    req.log.error({ err }, "Failed to delete qualification question");
    res.status(500).json({ error: "Internal server error" });
  }
});

export default router;
