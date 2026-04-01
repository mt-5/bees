import { Hono } from "hono";
import { EventType } from "@bees/shared";
import { prisma } from "../db/client";
import { appendEvent } from "../engine/events";
import { processEvent } from "../engine/state-machine";
import { executeSideEffects } from "../engine/notifier";
import { broadcastEvent } from "../ws/hub";
import { stopContainer, removeContainer } from "../docker/manager";
import { fetchTicket } from "../integrations/jira";
import { decomposeTicket } from "../engine/decomposer";

const workflows = new Hono();

/**
 * POST /api/workflows - Create a new workflow
 */
workflows.post("/api/workflows", async (c) => {
  const body = await c.req.json<{
    name: string;
    sourceType: string;
    sourceRef?: string;
    tasks?: Array<{
      name: string;
      dependsOn?: string[];
      mode?: "ONE_SHOT" | "GUIDED";
      context?: Record<string, unknown>;
      order?: number;
    }>;
  }>();

  const workflow = await prisma.workflow.create({
    data: {
      name: body.name,
      sourceType: body.sourceType,
      sourceRef: body.sourceRef ?? null,
    },
  });

  // Append workflow.created event
  const createdEvent = await appendEvent(prisma, workflow.id, {
    type: EventType.WorkflowCreated,
    workflowId: workflow.id,
    name: body.name,
  });

  await processEvent(prisma, {
    workflowId: workflow.id,
    type: createdEvent.type,
    payload: createdEvent.payload as Record<string, unknown>,
  });

  // Determine tasks: either from Jira decomposition or from the request body
  let tasks = body.tasks ?? [];

  if (body.sourceType === "jira" && body.sourceRef) {
    const ticket = await fetchTicket(body.sourceRef);
    const decomposed = await decomposeTicket(ticket);
    tasks = decomposed.map((t, idx) => ({
      name: t.name,
      dependsOn: t.dependsOn,
      mode: t.mode,
      context: { ...t.context, templateName: t.templateName },
      order: idx,
    }));
  }

  // If tasks available, create them and emit workflow.decomposed
  if (tasks.length > 0) {
    const createdTasks = await Promise.all(
      tasks.map((t, idx) =>
        prisma.task.create({
          data: {
            workflowId: workflow.id,
            name: t.name,
            dependsOn: t.dependsOn ?? [],
            mode: t.mode ?? "ONE_SHOT",
            context: t.context ?? {},
            order: t.order ?? idx,
          },
        })
      )
    );

    const decomposedEvent = await appendEvent(prisma, workflow.id, {
      type: EventType.WorkflowDecomposed,
      workflowId: workflow.id,
      taskIds: createdTasks.map((t: { id: string }) => t.id),
    });

    const effects = await processEvent(prisma, {
      workflowId: workflow.id,
      type: decomposedEvent.type,
      payload: decomposedEvent.payload as Record<string, unknown>,
    });

    await executeSideEffects(effects);
  }

  const result = await prisma.workflow.findUnique({
    where: { id: workflow.id },
    include: { tasks: true },
  });

  // Notify dashboard of the new workflow
  broadcastEvent(workflow.id, {
    id: workflow.id,
    workflowId: workflow.id,
    type: "workflow.created",
    payload: { name: body.name },
    sequence: 0,
    createdAt: new Date().toISOString(),
  });

  return c.json(result, 201);
});

/**
 * GET /api/workflows - List all workflows with task counts
 */
workflows.get("/api/workflows", async (c) => {
  const items = await prisma.workflow.findMany({
    include: {
      _count: { select: { tasks: true } },
    },
    orderBy: { createdAt: "desc" },
  });

  return c.json(items);
});

/**
 * GET /api/workflows/:id - Get workflow with tasks, agents, and gates
 */
workflows.get("/api/workflows/:id", async (c) => {
  const id = c.req.param("id");

  const workflow = await prisma.workflow.findUnique({
    where: { id },
    include: {
      tasks: {
        include: {
          agent: true,
          gates: true,
        },
        orderBy: { order: "asc" },
      },
    },
  });

  if (!workflow) {
    return c.json({ error: "Workflow not found" }, 404);
  }

  return c.json(workflow);
});

/**
 * DELETE /api/workflows/:id - Delete workflow and all related records
 */
workflows.delete("/api/workflows/:id", async (c) => {
  const id = c.req.param("id");

  const workflow = await prisma.workflow.findUnique({
    where: { id },
    include: { tasks: { select: { id: true } } },
  });

  if (!workflow) {
    return c.json({ error: "Workflow not found" }, 404);
  }

  const taskIds = workflow.tasks.map((t: { id: string }) => t.id);

  // Delete in dependency order
  await prisma.$transaction([
    prisma.agentQuestion.deleteMany({ where: { taskId: { in: taskIds } } }),
    prisma.gate.deleteMany({ where: { taskId: { in: taskIds } } }),
    prisma.event.deleteMany({ where: { workflowId: id } }),
    prisma.task.deleteMany({ where: { workflowId: id } }),
    prisma.workflow.delete({ where: { id } }),
  ]);

  return c.json({ ok: true });
});

/**
 * POST /api/workflows/:id/pause - Pause all running tasks in a workflow
 */
workflows.post("/api/workflows/:id/pause", async (c) => {
  const id = c.req.param("id");

  const workflow = await prisma.workflow.findUnique({
    where: { id },
    include: { tasks: { include: { agent: true } } },
  });

  if (!workflow) {
    return c.json({ error: "Workflow not found" }, 404);
  }

  const runningTasks = workflow.tasks.filter(
    (t) => t.status === "RUNNING" || t.status === "QUEUED"
  );

  for (const task of runningTasks) {
    if (task.agent?.containerId) {
      try {
        await stopContainer(task.agent.containerId);
      } catch (err) {
        console.error(`[pause] Failed to stop container for agent ${task.agent.id}:`, err);
      }
    }
    await prisma.task.update({
      where: { id: task.id },
      data: { status: "PAUSED" },
    });
    if (task.agent) {
      await prisma.agent.update({
        where: { id: task.agent.id },
        data: { status: "STOPPED", stoppedAt: new Date() },
      });
    }
  }

  await prisma.workflow.update({
    where: { id },
    data: { status: "PAUSED" },
  });

  broadcastEvent(id, {
    id,
    workflowId: id,
    type: "workflow.paused",
    payload: { pausedTasks: runningTasks.length },
    sequence: 0,
    createdAt: new Date().toISOString(),
  });

  return c.json({ ok: true, pausedTasks: runningTasks.length });
});

/**
 * POST /api/workflows/:id/cancel - Cancel workflow, stop all agents, cleanup containers
 */
workflows.post("/api/workflows/:id/cancel", async (c) => {
  const id = c.req.param("id");

  const workflow = await prisma.workflow.findUnique({
    where: { id },
    include: { tasks: { include: { agent: true } } },
  });

  if (!workflow) {
    return c.json({ error: "Workflow not found" }, 404);
  }

  for (const task of workflow.tasks) {
    if (task.agent?.containerId) {
      try {
        await removeContainer(task.agent.containerId, task.agent.id);
      } catch (err) {
        console.error(`[cancel] Failed to remove container for agent ${task.agent.id}:`, err);
      }
      await prisma.agent.update({
        where: { id: task.agent.id },
        data: { status: "STOPPED", stoppedAt: new Date() },
      });
    }
    if (task.status !== "COMPLETED" && task.status !== "FAILED") {
      await prisma.task.update({
        where: { id: task.id },
        data: { status: "CANCELLED" },
      });
    }
  }

  await prisma.workflow.update({
    where: { id },
    data: { status: "CANCELLED" },
  });

  broadcastEvent(id, {
    id,
    workflowId: id,
    type: "workflow.cancelled",
    payload: {},
    sequence: 0,
    createdAt: new Date().toISOString(),
  });

  return c.json({ ok: true });
});

/**
 * POST /api/agents/:id/kill - Kill a specific agent container
 */
workflows.post("/api/agents/:id/kill", async (c) => {
  const id = c.req.param("id");

  const agent = await prisma.agent.findUnique({
    where: { id },
    include: { task: true },
  });

  if (!agent) {
    return c.json({ error: "Agent not found" }, 404);
  }

  if (agent.containerId) {
    try {
      await removeContainer(agent.containerId, agent.id);
    } catch (err) {
      console.error(`[kill] Failed to remove container for agent ${id}:`, err);
    }
  }

  await prisma.agent.update({
    where: { id },
    data: { status: "STOPPED", stoppedAt: new Date() },
  });

  await prisma.task.update({
    where: { id: agent.taskId },
    data: { status: "FAILED" },
  });

  if (agent.task) {
    broadcastEvent(agent.task.workflowId, {
      id: agent.id,
      workflowId: agent.task.workflowId,
      type: "agent.killed",
      payload: { agentId: id, taskId: agent.taskId },
      sequence: 0,
      createdAt: new Date().toISOString(),
    });
  }

  return c.json({ ok: true });
});

export default workflows;
