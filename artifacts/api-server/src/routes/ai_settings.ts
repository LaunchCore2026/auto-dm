import { Router } from "express";
import { db } from "@workspace/db";
import { aiSettingsTable } from "@workspace/db";
import { UpdateAiSettingsBody } from "@workspace/api-zod";

const router = Router();

router.get("/", async (req, res) => {
  try {
    const settings = await db.select().from(aiSettingsTable).limit(1);
    if (!settings[0]) {
      // Create default settings
      const [created] = await db.insert(aiSettingsTable).values({}).returning();
      return res.json(created);
    }
    res.json(settings[0]);
  } catch (err) {
    req.log.error({ err }, "Failed to get AI settings");
    res.status(500).json({ error: "Internal server error" });
  }
});

router.patch("/", async (req, res) => {
  try {
    const body = UpdateAiSettingsBody.parse(req.body);
    const existing = await db.select().from(aiSettingsTable).limit(1);

    let result;
    if (!existing[0]) {
      const [created] = await db.insert(aiSettingsTable).values(body).returning();
      result = created;
    } else {
      const [updated] = await db.update(aiSettingsTable).set(body).returning();
      result = updated;
    }
    res.json(result);
  } catch (err) {
    req.log.error({ err }, "Failed to update AI settings");
    res.status(400).json({ error: "Invalid request" });
  }
});

export default router;
