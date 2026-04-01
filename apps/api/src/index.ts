import { Hono } from "hono";
import { cors } from "hono/cors";
import { prisma } from "./db/client";
import { initWebSocketHub, upgradeWebSocket, websocketHandler } from "./ws/hub";
import { initJobQueue } from "./jobs/queue";
import { registerEffectHandler } from "./engine/notifier";
import { checkWorkflowCompletion } from "./engine/state-machine";
import { createAgentContainer, stopContainer, removeContainer } from "./docker/manager";
import workflows from "./routes/workflows";
import tasks from "./routes/tasks";
import gates from "./routes/gates";
import templates from "./routes/templates";
import callbacks from "./routes/callbacks";

const app = new Hono();

app.use(
  "*",
  cors({
    origin: ["http://localhost:3000", "http://localhost:5173"],
    allowMethods: ["GET", "POST", "PUT", "DELETE", "PATCH", "OPTIONS"],
    allowHeaders: ["Content-Type", "Authorization"],
  })
);

const healthResponse = () => ({
  ok: true,
  timestamp: new Date().toISOString(),
});

app.get("/health", (c) => c.json(healthResponse()));
app.get("/api/health", (c) => c.json(healthResponse()));

// Mount route modules
app.route("/", workflows);
app.route("/", tasks);
app.route("/", gates);
app.route("/", templates);
app.route("/", callbacks);

export default app;

const port = Number(process.env.PORT) || 3001;

const server = Bun.serve({
  fetch(req, server) {
    // Attempt WebSocket upgrade for /ws path
    if (upgradeWebSocket(server, req)) {
      return; // Upgraded — Bun handles it from here
    }
    return app.fetch(req, server);
  },
  websocket: websocketHandler,
  port,
});

// ── Side effect handlers ──────────────────────────────────────────────────────

registerEffectHandler("spawn_agent", async (payload) => {
  const { taskId, workflowId } = payload as { taskId: string; workflowId: string };
  const task = await prisma.task.findUnique({ where: { id: taskId } });
  if (!task) {
    console.error(`[effects] spawn_agent: task ${taskId} not found`);
    return;
  }

  const agent = await prisma.agent.create({
    data: {
      status: "STARTING",
      containerId: "",
      tasks: { connect: { id: taskId } },
    },
  });

  try {
    const { containerId, branch } = await createAgentContainer(taskId, agent.id, {
      workflowId,
      taskName: task.name,
      repoUrl: (task.context as Record<string, unknown>)?.repoUrl as string ?? "",
      taskContext: task.context as Record<string, unknown>,
      mode: task.mode === "GUIDED" ? "guided" : "one_shot",
    });

    await prisma.agent.update({
      where: { id: agent.id },
      data: { containerId, status: "RUNNING", gitBranch: branch },
    });

    console.log(`[effects] spawn_agent: started container ${containerId} for task ${taskId}`);
  } catch (err) {
    console.error(`[effects] spawn_agent: failed to create container for task ${taskId}:`, err);
    await prisma.agent.update({
      where: { id: agent.id },
      data: { status: "CRASHED" },
    });
  }
});

registerEffectHandler("stop_agent", async (payload) => {
  const { agentId } = payload as { agentId: string };
  const agent = await prisma.agent.findUnique({ where: { id: agentId } });
  if (!agent?.containerId) {
    console.warn(`[effects] stop_agent: agent ${agentId} has no container`);
    return;
  }

  try {
    await stopContainer(agent.containerId);
    console.log(`[effects] stop_agent: stopped container for agent ${agentId}`);
  } catch (err) {
    console.error(`[effects] stop_agent: failed to stop container for agent ${agentId}:`, err);
  }
});

registerEffectHandler("check_workflow_completion", async (payload) => {
  const { workflowId } = payload as { workflowId: string };
  const completed = await checkWorkflowCompletion(prisma, workflowId);
  if (completed) {
    console.log(`[effects] check_workflow_completion: workflow ${workflowId} is complete`);
  }
});

registerEffectHandler("notify_gate", async (payload) => {
  const { gateId, taskId, workflowId } = payload as { gateId: string; taskId: string; workflowId: string };
  console.log(`[effects] notify_gate: gate=${gateId} task=${taskId} workflow=${workflowId} (dashboard notified via WebSocket)`);
});

registerEffectHandler("notify_question", async (payload) => {
  const { questionId, taskId, workflowId } = payload as { questionId: string; taskId: string; workflowId: string };
  console.log(`[effects] notify_question: question=${questionId} task=${taskId} workflow=${workflowId} (dashboard notified via WebSocket)`);
});

registerEffectHandler("signal_agent_continue", async (payload) => {
  const { taskId } = payload as { taskId: string };
  console.log(`[effects] signal_agent_continue: task=${taskId} (agent polls for resume)`);
});

registerEffectHandler("signal_agent_feedback", async (payload) => {
  const { taskId, gateId } = payload as { taskId: string; gateId: string };
  console.log(`[effects] signal_agent_feedback: task=${taskId} gate=${gateId} (agent polls for feedback)`);
});

// ── Initialize async subsystems ───────────────────────────────────────────────
(async () => {
  await initWebSocketHub(server);
  await initJobQueue(prisma);
  console.log(`API server running on http://localhost:${port}`);
})();
