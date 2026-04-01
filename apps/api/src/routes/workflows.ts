import { Hono } from "hono";
import { EventType } from "@bees/shared";
import { prisma } from "../db/client";
import { appendEvent } from "../engine/events";
import { processEvent } from "../engine/state-machine";
import { executeSideEffects } from "../engine/notifier";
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

export default workflows;
