import { Router } from "express";
import { db } from "@workspace/db";
import { conversationsTable, messagesTable, leadsTable } from "@workspace/db";
import { eq, desc } from "drizzle-orm";
import { WidgetSendMessageBody } from "@workspace/api-zod";

const router = Router();

// TODO: Replace simulated AI responses with real OpenAI API when key is configured
router.post("/message", async (req, res) => {
  try {
    const body = WidgetSendMessageBody.parse(req.body);

    // Find or create a lead for this session
    let lead = null;
    if (body.visitorEmail) {
      const [existing] = await db.select().from(leadsTable).where(eq(leadsTable.email, body.visitorEmail));
      lead = existing ?? null;
    }

    if (!lead && body.visitorName) {
      const [created] = await db
        .insert(leadsTable)
        .values({
          name: body.visitorName ?? "Website Visitor",
          email: body.visitorEmail ?? null,
          channel: "website",
          source: "chat_widget",
          status: "new",
          sentiment: "cold",
          leadScore: 10,
        })
        .returning();
      lead = created;
    }

    // Find or create conversation for this sessionId
    let conversation = null;
    const allConvs = await db
      .select()
      .from(conversationsTable)
      .where(eq(conversationsTable.channel, "website"))
      .orderBy(desc(conversationsTable.createdAt))
      .limit(50);

    // Simple session-to-conversation mapping via tags field storing sessionId
    const sessionConv = allConvs.find((c) => c.tags === `session:${body.sessionId}`);
    if (sessionConv) {
      conversation = sessionConv;
    } else {
      const [created] = await db
        .insert(conversationsTable)
        .values({
          leadId: lead?.id ?? null,
          channel: "website",
          status: "open",
          tags: `session:${body.sessionId}`,
          aiHandled: true,
          lastMessageAt: new Date(),
        })
        .returning();
      conversation = created;
    }

    // Save inbound message
    await db.insert(messagesTable).values({
      conversationId: conversation.id,
      sender: "lead",
      content: body.message,
      isAi: false,
    });

    // Generate simulated AI reply
    // TODO: Replace with OpenAI ChatCompletion call using knowledge base context
    const msg = body.message.toLowerCase();
    let reply = "Thanks for reaching out! How can I help you today?";

    if (msg.includes("price") || msg.includes("cost")) {
      reply = "Great question! Our pricing depends on your specific needs. Could you share a bit about your business so I can give you a more accurate answer?";
    } else if (msg.includes("book") || msg.includes("schedule") || msg.includes("appointment")) {
      reply = "I'd love to schedule a call with you! You can book a time directly here: [BOOKING_LINK]. What works best for you?";
    } else if (msg.includes("help") || msg.includes("support")) {
      reply = "I'm here to help! Let me connect you with the right person. Could you describe what you need assistance with?";
    } else if (msg.includes("hello") || msg.includes("hi") || msg.includes("hey")) {
      reply = "Hi there! Welcome. I'm here to help answer your questions and connect you with our team. What can I help you with today?";
    } else if (msg.includes("service") || msg.includes("offer") || msg.includes("product")) {
      reply = "We offer a range of services tailored to businesses like yours. Could you tell me what specific challenge you're trying to solve?";
    }

    // Save AI reply
    await db.insert(messagesTable).values({
      conversationId: conversation.id,
      sender: "ai",
      content: reply,
      isAi: true,
    });

    // Update conversation lastMessageAt
    await db
      .update(conversationsTable)
      .set({ lastMessageAt: new Date() })
      .where(eq(conversationsTable.id, conversation.id));

    res.json({
      reply,
      sessionId: body.sessionId,
      conversationId: conversation.id,
    });
  } catch (err) {
    req.log.error({ err }, "Failed to process widget message");
    res.status(400).json({ error: "Invalid request" });
  }
});

router.get("/script", async (req, res) => {
  try {
    const host = req.headers.host ?? "yourapp.replit.app";
    const scriptUrl = `https://${host}/api/launchcore-chat-widget.js`;
    const embedCode = `<!-- LaunchCore Conversations Chat Widget -->
<script>
  window.LaunchCoreConfig = {
    apiUrl: "https://${host}/api",
    // Add your business name and color here
    botName: "Support",
    primaryColor: "#6366f1"
  };
</script>
<script src="${scriptUrl}" async></script>`;

    res.json({ scriptUrl, embedCode });
  } catch (err) {
    req.log.error({ err }, "Failed to get widget script info");
    res.status(500).json({ error: "Internal server error" });
  }
});

export default router;
