import { Router } from "express";
import { db } from "@workspace/db";
import { conversationsTable, leadsTable, messagesTable } from "@workspace/db";
import { eq, desc, sql } from "drizzle-orm";
import {
  ListConversationsQueryParams,
  CreateConversationBody,
  UpdateConversationBody,
  SendMessageBody,
} from "@workspace/api-zod";

const router = Router();

router.get("/", async (req, res) => {
  try {
    const parsed = ListConversationsQueryParams.safeParse(req.query);
    const filters = parsed.success ? parsed.data : {};

    let query = db.select().from(conversationsTable).orderBy(desc(conversationsTable.lastMessageAt));
    const conversations = await query;

    const filtered = conversations.filter((c) => {
      if (filters.status && c.status !== filters.status) return false;
      if (filters.sentiment && c.sentiment !== filters.sentiment) return false;
      return true;
    });

    const withLeads = await Promise.all(
      filtered.map(async (conv) => {
        if (!conv.leadId) return { ...conv, lead: null };
        const [lead] = await db.select().from(leadsTable).where(eq(leadsTable.id, conv.leadId));
        return { ...conv, lead: lead ?? null };
      })
    );

    res.json(withLeads);
  } catch (err) {
    req.log.error({ err }, "Failed to list conversations");
    res.status(500).json({ error: "Internal server error" });
  }
});

router.post("/", async (req, res) => {
  try {
    const body = CreateConversationBody.parse(req.body);
    const [conv] = await db.insert(conversationsTable).values(body).returning();
    res.status(201).json(conv);
  } catch (err) {
    req.log.error({ err }, "Failed to create conversation");
    res.status(400).json({ error: "Invalid request" });
  }
});

router.get("/:id", async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    const [conv] = await db.select().from(conversationsTable).where(eq(conversationsTable.id, id));
    if (!conv) return res.status(404).json({ error: "Not found" });

    let lead = null;
    if (conv.leadId) {
      const [l] = await db.select().from(leadsTable).where(eq(leadsTable.id, conv.leadId));
      lead = l ?? null;
    }
    res.json({ ...conv, lead });
  } catch (err) {
    req.log.error({ err }, "Failed to get conversation");
    res.status(500).json({ error: "Internal server error" });
  }
});

router.patch("/:id", async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    const body = UpdateConversationBody.parse(req.body);
    const [updated] = await db.update(conversationsTable).set(body).where(eq(conversationsTable.id, id)).returning();
    if (!updated) return res.status(404).json({ error: "Not found" });
    res.json(updated);
  } catch (err) {
    req.log.error({ err }, "Failed to update conversation");
    res.status(400).json({ error: "Invalid request" });
  }
});

// Messages
router.get("/:id/messages", async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    const messages = await db
      .select()
      .from(messagesTable)
      .where(eq(messagesTable.conversationId, id))
      .orderBy(messagesTable.createdAt);
    res.json(messages);
  } catch (err) {
    req.log.error({ err }, "Failed to list messages");
    res.status(500).json({ error: "Internal server error" });
  }
});

router.post("/:id/messages", async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    const body = SendMessageBody.parse(req.body);
    const [msg] = await db.insert(messagesTable).values({ ...body, conversationId: id }).returning();
    // Update lastMessageAt on conversation
    await db.update(conversationsTable).set({ lastMessageAt: new Date() }).where(eq(conversationsTable.id, id));
    res.status(201).json(msg);
  } catch (err) {
    req.log.error({ err }, "Failed to send message");
    res.status(400).json({ error: "Invalid request" });
  }
});

// AI Reply Engine
// TODO: Replace simulated AI logic with real OpenAI API call when ready
router.post("/:id/ai-reply", async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    const [conv] = await db.select().from(conversationsTable).where(eq(conversationsTable.id, id));
    if (!conv) return res.status(404).json({ error: "Not found" });

    const messages = await db
      .select()
      .from(messagesTable)
      .where(eq(messagesTable.conversationId, id))
      .orderBy(desc(messagesTable.createdAt))
      .limit(5);

    const lastMsg = messages[0]?.content?.toLowerCase() ?? "";

    // Simulate intent detection
    let intent = "general_inquiry";
    let sentiment = conv.sentiment ?? "warm";
    let suggestedAction = "Send follow-up";
    let leadScoreDelta = 0;
    let reply = "Thank you for reaching out! I'd love to learn more about your needs. Could you tell me more about your business?";

    if (lastMsg.includes("price") || lastMsg.includes("cost") || lastMsg.includes("budget")) {
      intent = "pricing_inquiry";
      sentiment = "hot";
      leadScoreDelta = 10;
      suggestedAction = "Send pricing info";
      reply = "Great question! Our pricing is tailored to your specific needs. To give you an accurate quote, could you share your monthly budget range?";
    } else if (lastMsg.includes("book") || lastMsg.includes("schedule") || lastMsg.includes("appointment") || lastMsg.includes("meeting")) {
      intent = "booking_intent";
      sentiment = "hot";
      leadScoreDelta = 20;
      suggestedAction = "Send booking link";
      reply = "I'd love to set up a call! Here's my booking link where you can pick a time that works for you: [BOOKING_LINK]";
    } else if (lastMsg.includes("help") || lastMsg.includes("support") || lastMsg.includes("issue") || lastMsg.includes("problem")) {
      intent = "support_request";
      sentiment = "support";
      leadScoreDelta = -5;
      suggestedAction = "Escalate to human";
      reply = "I'm sorry to hear you're having trouble. Let me connect you with a specialist who can help resolve this right away.";
    } else if (lastMsg.includes("not interested") || lastMsg.includes("no thanks") || lastMsg.includes("stop")) {
      intent = "disqualified";
      sentiment = "cold";
      leadScoreDelta = -15;
      suggestedAction = "Close conversation";
      reply = "No worries at all! If you ever change your mind, we're here to help. Have a great day!";
    }

    res.json({ reply, intent, sentiment, suggestedAction, leadScoreDelta });
  } catch (err) {
    req.log.error({ err }, "Failed to generate AI reply");
    res.status(500).json({ error: "Internal server error" });
  }
});

// Mark qualified
router.post("/:id/qualify", async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    const [updated] = await db
      .update(conversationsTable)
      .set({ isQualified: true, status: "qualified" })
      .where(eq(conversationsTable.id, id))
      .returning();
    if (!updated) return res.status(404).json({ error: "Not found" });
    res.json(updated);
  } catch (err) {
    req.log.error({ err }, "Failed to qualify conversation");
    res.status(500).json({ error: "Internal server error" });
  }
});

// Mark booked
router.post("/:id/book", async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    const [updated] = await db
      .update(conversationsTable)
      .set({ isBooked: true, status: "booked" })
      .where(eq(conversationsTable.id, id))
      .returning();
    if (!updated) return res.status(404).json({ error: "Not found" });
    res.json(updated);
  } catch (err) {
    req.log.error({ err }, "Failed to book conversation");
    res.status(500).json({ error: "Internal server error" });
  }
});

export default router;
