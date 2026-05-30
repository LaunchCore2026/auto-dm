import { Router, type IRouter } from "express";
import healthRouter from "./health";
import dashboardRouter from "./dashboard";
import conversationsRouter from "./conversations";
import leadsRouter from "./leads";
import automationFlowsRouter from "./automation_flows";
import qualificationRouter from "./qualification";
import knowledgeBaseRouter from "./knowledge_base";
import followupSequencesRouter from "./followup_sequences";
import integrationsRouter from "./integrations";
import aiSettingsRouter from "./ai_settings";
import appointmentsRouter from "./appointments";
import chatWidgetRouter from "./chat_widget";

const router: IRouter = Router();

router.use(healthRouter);
router.use("/dashboard", dashboardRouter);
router.use("/conversations", conversationsRouter);
router.use("/leads", leadsRouter);
router.use("/automation-flows", automationFlowsRouter);
router.use("/qualification-questions", qualificationRouter);
router.use("/knowledge-base", knowledgeBaseRouter);
router.use("/followup-sequences", followupSequencesRouter);
router.use("/integrations", integrationsRouter);
router.use("/ai-settings", aiSettingsRouter);
router.use("/appointments", appointmentsRouter);
router.use("/chat-widget", chatWidgetRouter);

export default router;
