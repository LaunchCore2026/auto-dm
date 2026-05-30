import { Router } from "express";
import { db } from "@workspace/db";
import { leadsTable } from "@workspace/db";
import { eq, desc } from "drizzle-orm";
import { ListLeadsQueryParams, CreateLeadBody, UpdateLeadBody, UpdateLeadScoreBody } from "@workspace/api-zod";

const router = Router();

router.get("/", async (req, res) => {
  try {
    const parsed = ListLeadsQueryParams.safeParse(req.query);
    const filters = parsed.success ? parsed.data : {};

    let leads = await db.select().from(leadsTable).orderBy(desc(leadsTable.createdAt));

    if (filters.status) leads = leads.filter((l) => l.status === filters.status);
    if (filters.sentiment) leads = leads.filter((l) => l.sentiment === filters.sentiment);
    if (filters.search) {
      const s = filters.search.toLowerCase();
      leads = leads.filter(
        (l) =>
          l.name.toLowerCase().includes(s) ||
          (l.email ?? "").toLowerCase().includes(s) ||
          (l.phone ?? "").toLowerCase().includes(s)
      );
    }

    res.json(leads);
  } catch (err) {
    req.log.error({ err }, "Failed to list leads");
    res.status(500).json({ error: "Internal server error" });
  }
});

router.post("/", async (req, res) => {
  try {
    const body = CreateLeadBody.parse(req.body);
    const [lead] = await db.insert(leadsTable).values(body).returning();
    res.status(201).json(lead);
  } catch (err) {
    req.log.error({ err }, "Failed to create lead");
    res.status(400).json({ error: "Invalid request" });
  }
});

router.get("/:id", async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    const [lead] = await db.select().from(leadsTable).where(eq(leadsTable.id, id));
    if (!lead) return res.status(404).json({ error: "Not found" });
    res.json(lead);
  } catch (err) {
    req.log.error({ err }, "Failed to get lead");
    res.status(500).json({ error: "Internal server error" });
  }
});

router.patch("/:id", async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    const body = UpdateLeadBody.parse(req.body);
    const [updated] = await db.update(leadsTable).set({ ...body, lastInteractionAt: new Date() }).where(eq(leadsTable.id, id)).returning();
    if (!updated) return res.status(404).json({ error: "Not found" });
    res.json(updated);
  } catch (err) {
    req.log.error({ err }, "Failed to update lead");
    res.status(400).json({ error: "Invalid request" });
  }
});

router.delete("/:id", async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    await db.delete(leadsTable).where(eq(leadsTable.id, id));
    res.status(204).send();
  } catch (err) {
    req.log.error({ err }, "Failed to delete lead");
    res.status(500).json({ error: "Internal server error" });
  }
});

router.patch("/:id/score", async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    const body = UpdateLeadScoreBody.parse(req.body);
    const score = Math.max(0, Math.min(100, body.leadScore));
    const sentiment = score >= 70 ? "hot" : score >= 40 ? "warm" : "cold";
    const [updated] = await db
      .update(leadsTable)
      .set({ leadScore: score, sentiment, lastInteractionAt: new Date() })
      .where(eq(leadsTable.id, id))
      .returning();
    if (!updated) return res.status(404).json({ error: "Not found" });
    res.json(updated);
  } catch (err) {
    req.log.error({ err }, "Failed to update lead score");
    res.status(400).json({ error: "Invalid request" });
  }
});

router.post("/:id/book", async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    const [updated] = await db
      .update(leadsTable)
      .set({ status: "booked", lastInteractionAt: new Date() })
      .where(eq(leadsTable.id, id))
      .returning();
    if (!updated) return res.status(404).json({ error: "Not found" });
    res.json(updated);
  } catch (err) {
    req.log.error({ err }, "Failed to book lead");
    res.status(500).json({ error: "Internal server error" });
  }
});

export default router;
