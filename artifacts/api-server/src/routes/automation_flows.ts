import { Router } from "express";
import { db } from "@workspace/db";
import { automationFlowsTable } from "@workspace/db";
import { eq, desc } from "drizzle-orm";
import {
  CreateAutomationFlowBody,
  UpdateAutomationFlowBody,
} from "@workspace/api-zod";

const router = Router();

router.get("/", async (req, res) => {
  try {
    const flows = await db.select().from(automationFlowsTable).orderBy(desc(automationFlowsTable.createdAt));
    res.json(flows);
  } catch (err) {
    req.log.error({ err }, "Failed to list automation flows");
    res.status(500).json({ error: "Internal server error" });
  }
});

router.post("/", async (req, res) => {
  try {
    const body = CreateAutomationFlowBody.parse(req.body);
    const [flow] = await db.insert(automationFlowsTable).values(body).returning();
    res.status(201).json(flow);
  } catch (err) {
    req.log.error({ err }, "Failed to create automation flow");
    res.status(400).json({ error: "Invalid request" });
  }
});

router.get("/:id", async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    const [flow] = await db.select().from(automationFlowsTable).where(eq(automationFlowsTable.id, id));
    if (!flow) return res.status(404).json({ error: "Not found" });
    res.json(flow);
  } catch (err) {
    req.log.error({ err }, "Failed to get automation flow");
    res.status(500).json({ error: "Internal server error" });
  }
});

router.patch("/:id", async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    const body = UpdateAutomationFlowBody.parse(req.body);
    const [updated] = await db.update(automationFlowsTable).set(body).where(eq(automationFlowsTable.id, id)).returning();
    if (!updated) return res.status(404).json({ error: "Not found" });
    res.json(updated);
  } catch (err) {
    req.log.error({ err }, "Failed to update automation flow");
    res.status(400).json({ error: "Invalid request" });
  }
});

router.delete("/:id", async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    await db.delete(automationFlowsTable).where(eq(automationFlowsTable.id, id));
    res.status(204).send();
  } catch (err) {
    req.log.error({ err }, "Failed to delete automation flow");
    res.status(500).json({ error: "Internal server error" });
  }
});

// Test flow — simulates running the automation
router.post("/:id/test", async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    const [flow] = await db.select().from(automationFlowsTable).where(eq(automationFlowsTable.id, id));
    if (!flow) return res.status(404).json({ error: "Not found" });

    const steps = [
      `Trigger detected: "${flow.trigger}"`,
      flow.triggerCondition ? `Trigger condition met: ${flow.triggerCondition}` : "No trigger condition set",
      flow.condition ? `Condition evaluated: ${flow.condition}` : "No filter condition",
      `Action executed: "${flow.action}"`,
      flow.actionPayload ? `Payload: ${flow.actionPayload}` : "No action payload",
      "Flow test completed successfully",
    ];

    res.json({ success: true, message: `Flow "${flow.name}" tested successfully`, steps });
  } catch (err) {
    req.log.error({ err }, "Failed to test automation flow");
    res.status(500).json({ error: "Internal server error" });
  }
});

export default router;
