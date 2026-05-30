import { Router } from "express";
import { db } from "@workspace/db";
import { integrationsTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import { UpdateIntegrationBody } from "@workspace/api-zod";

const router = Router();

router.get("/", async (req, res) => {
  try {
    const integrations = await db.select().from(integrationsTable).orderBy(integrationsTable.id);
    res.json(integrations);
  } catch (err) {
    req.log.error({ err }, "Failed to list integrations");
    res.status(500).json({ error: "Internal server error" });
  }
});

router.patch("/:id", async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    const body = UpdateIntegrationBody.parse(req.body);
    const [updated] = await db.update(integrationsTable).set(body).where(eq(integrationsTable.id, id)).returning();
    if (!updated) return res.status(404).json({ error: "Not found" });
    res.json(updated);
  } catch (err) {
    req.log.error({ err }, "Failed to update integration");
    res.status(400).json({ error: "Invalid request" });
  }
});

export default router;
