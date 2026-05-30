import { Router } from "express";
import { db } from "@workspace/db";
import {
  conversationsTable,
  leadsTable,
  appointmentsTable,
} from "@workspace/db";
import { count, eq, gte, sql } from "drizzle-orm";

const router = Router();

router.get("/stats", async (req, res) => {
  try {
    const [totalConv] = await db.select({ count: count() }).from(conversationsTable);
    const [newLeads] = await db.select({ count: count() }).from(leadsTable).where(eq(leadsTable.status, "new"));
    const [hotLeads] = await db.select({ count: count() }).from(leadsTable).where(eq(leadsTable.sentiment, "hot"));
    const [booked] = await db.select({ count: count() }).from(appointmentsTable).where(eq(appointmentsTable.status, "confirmed"));
    const [followups] = await db.select({ count: count() }).from(leadsTable).where(eq(leadsTable.status, "contacted"));
    const [aiHandled] = await db.select({ count: count() }).from(conversationsTable).where(eq(conversationsTable.aiHandled, true));

    res.json({
      totalConversations: totalConv?.count ?? 0,
      newLeads: newLeads?.count ?? 0,
      hotLeads: hotLeads?.count ?? 0,
      bookedAppointments: booked?.count ?? 0,
      followupsPending: followups?.count ?? 0,
      aiHandledConversations: aiHandled?.count ?? 0,
    });
  } catch (err) {
    req.log.error({ err }, "Failed to get dashboard stats");
    res.status(500).json({ error: "Internal server error" });
  }
});

router.get("/recent-conversations", async (req, res) => {
  try {
    const conversations = await db
      .select()
      .from(conversationsTable)
      .orderBy(sql`${conversationsTable.lastMessageAt} DESC NULLS LAST`)
      .limit(10);

    const withLeads = await Promise.all(
      conversations.map(async (conv) => {
        if (!conv.leadId) return { ...conv, lead: null };
        const [lead] = await db.select().from(leadsTable).where(eq(leadsTable.id, conv.leadId));
        return { ...conv, lead: lead ?? null };
      })
    );

    res.json(withLeads);
  } catch (err) {
    req.log.error({ err }, "Failed to get recent conversations");
    res.status(500).json({ error: "Internal server error" });
  }
});

router.get("/lead-score-breakdown", async (req, res) => {
  try {
    const [hot] = await db.select({ count: count() }).from(leadsTable).where(gte(leadsTable.leadScore, 70));
    const [warm] = await db.select({ count: count() }).from(leadsTable).where(sql`${leadsTable.leadScore} >= 40 AND ${leadsTable.leadScore} < 70`);
    const [cold] = await db.select({ count: count() }).from(leadsTable).where(sql`${leadsTable.leadScore} < 40`);

    res.json({
      hot: hot?.count ?? 0,
      warm: warm?.count ?? 0,
      cold: cold?.count ?? 0,
    });
  } catch (err) {
    req.log.error({ err }, "Failed to get lead score breakdown");
    res.status(500).json({ error: "Internal server error" });
  }
});

export default router;
