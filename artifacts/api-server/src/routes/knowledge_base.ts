import { Router } from "express";
import { db } from "@workspace/db";
import { knowledgeBaseTable } from "@workspace/db";
import { eq, desc } from "drizzle-orm";
import {
  ListKnowledgeBaseItemsQueryParams,
  CreateKnowledgeBaseItemBody,
  UpdateKnowledgeBaseItemBody,
} from "@workspace/api-zod";

const router = Router();

router.get("/", async (req, res) => {
  try {
    const parsed = ListKnowledgeBaseItemsQueryParams.safeParse(req.query);
    const filters = parsed.success ? parsed.data : {};

    let items = await db.select().from(knowledgeBaseTable).orderBy(desc(knowledgeBaseTable.createdAt));

    if (filters.category) items = items.filter((i) => i.category === filters.category);
    if (filters.active !== undefined) items = items.filter((i) => i.isActive === filters.active);

    res.json(items);
  } catch (err) {
    req.log.error({ err }, "Failed to list knowledge base items");
    res.status(500).json({ error: "Internal server error" });
  }
});

router.post("/", async (req, res) => {
  try {
    const body = CreateKnowledgeBaseItemBody.parse(req.body);
    const [item] = await db.insert(knowledgeBaseTable).values(body).returning();
    res.status(201).json(item);
  } catch (err) {
    req.log.error({ err }, "Failed to create knowledge base item");
    res.status(400).json({ error: "Invalid request" });
  }
});

router.get("/:id", async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    const [item] = await db.select().from(knowledgeBaseTable).where(eq(knowledgeBaseTable.id, id));
    if (!item) return res.status(404).json({ error: "Not found" });
    res.json(item);
  } catch (err) {
    req.log.error({ err }, "Failed to get knowledge base item");
    res.status(500).json({ error: "Internal server error" });
  }
});

router.patch("/:id", async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    const body = UpdateKnowledgeBaseItemBody.parse(req.body);
    const [updated] = await db.update(knowledgeBaseTable).set(body).where(eq(knowledgeBaseTable.id, id)).returning();
    if (!updated) return res.status(404).json({ error: "Not found" });
    res.json(updated);
  } catch (err) {
    req.log.error({ err }, "Failed to update knowledge base item");
    res.status(400).json({ error: "Invalid request" });
  }
});

router.delete("/:id", async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    await db.delete(knowledgeBaseTable).where(eq(knowledgeBaseTable.id, id));
    res.status(204).send();
  } catch (err) {
    req.log.error({ err }, "Failed to delete knowledge base item");
    res.status(500).json({ error: "Internal server error" });
  }
});

export default router;
