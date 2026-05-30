import { Router } from "express";
import { db } from "@workspace/db";
import { followupSequencesTable, followupStepsTable } from "@workspace/db";
import { eq, desc, asc } from "drizzle-orm";
import {
  CreateFollowupSequenceBody,
  UpdateFollowupSequenceBody,
  StartFollowupSequenceBody,
} from "@workspace/api-zod";

const router = Router();

async function getSequenceWithSteps(id: number) {
  const [seq] = await db.select().from(followupSequencesTable).where(eq(followupSequencesTable.id, id));
  if (!seq) return null;
  const steps = await db
    .select()
    .from(followupStepsTable)
    .where(eq(followupStepsTable.sequenceId, id))
    .orderBy(asc(followupStepsTable.stepOrder));
  return { ...seq, steps };
}

router.get("/", async (req, res) => {
  try {
    const sequences = await db.select().from(followupSequencesTable).orderBy(desc(followupSequencesTable.createdAt));
    const withSteps = await Promise.all(
      sequences.map(async (seq) => {
        const steps = await db
          .select()
          .from(followupStepsTable)
          .where(eq(followupStepsTable.sequenceId, seq.id))
          .orderBy(asc(followupStepsTable.stepOrder));
        return { ...seq, steps };
      })
    );
    res.json(withSteps);
  } catch (err) {
    req.log.error({ err }, "Failed to list followup sequences");
    res.status(500).json({ error: "Internal server error" });
  }
});

router.post("/", async (req, res) => {
  try {
    const body = CreateFollowupSequenceBody.parse(req.body);
    const { steps, ...seqData } = body;
    const [seq] = await db.insert(followupSequencesTable).values(seqData).returning();

    if (steps && steps.length > 0) {
      await db.insert(followupStepsTable).values(
        steps.map((s) => ({ ...s, sequenceId: seq.id }))
      );
    }

    const full = await getSequenceWithSteps(seq.id);
    res.status(201).json(full);
  } catch (err) {
    req.log.error({ err }, "Failed to create followup sequence");
    res.status(400).json({ error: "Invalid request" });
  }
});

router.get("/:id", async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    const seq = await getSequenceWithSteps(id);
    if (!seq) return res.status(404).json({ error: "Not found" });
    res.json(seq);
  } catch (err) {
    req.log.error({ err }, "Failed to get followup sequence");
    res.status(500).json({ error: "Internal server error" });
  }
});

router.patch("/:id", async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    const body = UpdateFollowupSequenceBody.parse(req.body);
    const { steps, ...seqData } = body;

    const [updated] = await db.update(followupSequencesTable).set(seqData).where(eq(followupSequencesTable.id, id)).returning();
    if (!updated) return res.status(404).json({ error: "Not found" });

    if (steps !== undefined) {
      await db.delete(followupStepsTable).where(eq(followupStepsTable.sequenceId, id));
      if (steps.length > 0) {
        await db.insert(followupStepsTable).values(steps.map((s) => ({ ...s, sequenceId: id })));
      }
    }

    const full = await getSequenceWithSteps(id);
    res.json(full);
  } catch (err) {
    req.log.error({ err }, "Failed to update followup sequence");
    res.status(400).json({ error: "Invalid request" });
  }
});

router.delete("/:id", async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    await db.delete(followupStepsTable).where(eq(followupStepsTable.sequenceId, id));
    await db.delete(followupSequencesTable).where(eq(followupSequencesTable.id, id));
    res.status(204).send();
  } catch (err) {
    req.log.error({ err }, "Failed to delete followup sequence");
    res.status(500).json({ error: "Internal server error" });
  }
});

router.post("/:id/start", async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    const body = StartFollowupSequenceBody.parse(req.body);
    const seq = await getSequenceWithSteps(id);
    if (!seq) return res.status(404).json({ error: "Not found" });
    // TODO: Hook into a real job scheduler (e.g., BullMQ, cron) to send follow-up messages on schedule
    res.json({ success: true, message: `Sequence "${seq.name}" started for lead ${body.leadId}` });
  } catch (err) {
    req.log.error({ err }, "Failed to start followup sequence");
    res.status(400).json({ error: "Invalid request" });
  }
});

export default router;
