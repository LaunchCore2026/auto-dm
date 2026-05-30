import { Router } from "express";
import { db } from "@workspace/db";
import { appointmentsTable, leadsTable } from "@workspace/db";
import { eq, desc } from "drizzle-orm";
import { CreateAppointmentBody, UpdateAppointmentBody } from "@workspace/api-zod";

const router = Router();

router.get("/", async (req, res) => {
  try {
    const appointments = await db.select().from(appointmentsTable).orderBy(desc(appointmentsTable.createdAt));
    const withLeads = await Promise.all(
      appointments.map(async (appt) => {
        const [lead] = await db.select().from(leadsTable).where(eq(leadsTable.id, appt.leadId));
        return { ...appt, lead: lead ?? null };
      })
    );
    res.json(withLeads);
  } catch (err) {
    req.log.error({ err }, "Failed to list appointments");
    res.status(500).json({ error: "Internal server error" });
  }
});

router.post("/", async (req, res) => {
  try {
    const body = CreateAppointmentBody.parse(req.body);
    const [appt] = await db.insert(appointmentsTable).values(body).returning();
    const [lead] = await db.select().from(leadsTable).where(eq(leadsTable.id, appt.leadId));
    res.status(201).json({ ...appt, lead: lead ?? null });
  } catch (err) {
    req.log.error({ err }, "Failed to create appointment");
    res.status(400).json({ error: "Invalid request" });
  }
});

router.patch("/:id", async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    const body = UpdateAppointmentBody.parse(req.body);
    const [updated] = await db.update(appointmentsTable).set(body).where(eq(appointmentsTable.id, id)).returning();
    if (!updated) return res.status(404).json({ error: "Not found" });
    const [lead] = await db.select().from(leadsTable).where(eq(leadsTable.id, updated.leadId));
    res.json({ ...updated, lead: lead ?? null });
  } catch (err) {
    req.log.error({ err }, "Failed to update appointment");
    res.status(400).json({ error: "Invalid request" });
  }
});

export default router;
