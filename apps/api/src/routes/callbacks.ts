import { Hono } from "hono";
import { EventType } from "@bees/shared";
import { prisma } from "../db/client";
import { appendEvent } from "../engine/events";
import { processEvent, checkWorkflowCompletion } from "../engine/state-machine";
import { executeSideEffects } from "../engine/notifier";
import { broadcastEvent } from "../ws/hub";

const callbacks = new Hono();

/**
 * POST /api/callbacks/status - Agent reports status change
 */
callbacks.post("/api/callbacks/status", async (c) => {
  const body = await c.req.json<{
    agentId: string;
    taskId: string;
    status: string;
  }>();

  await prisma.agent.update({
    where: { id: body.agentId },
    data: { status: body.status as any },
  });

  return c.json({ ok: true });
});

/**
 * POST /api/callbacks/log - Agent sends a log entry
 */
callbacks.post("/api/callbacks/log", async (c) => {
  const body = await c.req.json<{
    agentId: string;
    taskId: string;
    message: string;
    level?: string;
  }>();

  const task = await prisma.task.findUnique({ where: { id: body.taskId } });
  if (!task) {
    return c.json({ error: "Task not found" }, 404);
  }

  const logEvent = await appendEvent(prisma, task.workflowId, {
    type: EventType.AgentLog,
    agentId: body.agentId,
    taskId: body.taskId,
    message: body.message,
    level: body.level ?? "info",
  });

  broadcastEvent(task.workflowId, {
    id: logEvent.id,
    workflowId: task.workflowId,
    type: logEvent.type,
    payload: logEvent.payload as Record<string, unknown>,
    sequence: logEvent.sequence,
    createdAt: logEvent.createdAt.toISOString(),
  });

  return c.json({ ok: true });
});

/**
 * POST /api/callbacks/gate - Agent requests a gate (approval checkpoint)
 */
callbacks.post("/api/callbacks/gate", async (c) => {
  const body = await c.req.json<{
    taskId: string;
    gateType: string;
    payload: Record<string, unknown>;
  }>();

  const task = await prisma.task.findUnique({ where: { id: body.taskId } });
  if (!task) {
    return c.json({ error: "Task not found" }, 404);
  }

  const gate = await prisma.gate.create({
    data: {
      taskId: body.taskId,
      type: body.gateType,
      status: "PENDING",
      payload: body.payload,
    },
  });

  const event = await appendEvent(prisma, task.workflowId, {
    type: EventType.GateWaiting,
    gateId: gate.id,
    taskId: body.taskId,
    gateType: body.gateType,
    payload: body.payload,
  });

  const effects = await processEvent(prisma, {
    workflowId: task.workflowId,
    type: event.type,
    payload: event.payload as Record<string, unknown>,
  });

  await executeSideEffects(effects);

  broadcastEvent(task.workflowId, {
    id: event.id,
    workflowId: task.workflowId,
    type: event.type,
    payload: event.payload as Record<string, unknown>,
    sequence: event.sequence,
    createdAt: event.createdAt.toISOString(),
  });

  return c.json({ gateId: gate.id }, 201);
});

/**
 * POST /api/callbacks/question - Agent asks a question to the user
 */
callbacks.post("/api/callbacks/question", async (c) => {
  const body = await c.req.json<{
    taskId: string;
    question: string;
  }>();

  const task = await prisma.task.findUnique({ where: { id: body.taskId } });
  if (!task) {
    return c.json({ error: "Task not found" }, 404);
  }

  const agentQuestion = await prisma.agentQuestion.create({
    data: {
      taskId: body.taskId,
      question: body.question,
    },
  });

  const event = await appendEvent(prisma, task.workflowId, {
    type: EventType.AgentQuestion,
    questionId: agentQuestion.id,
    taskId: body.taskId,
    question: body.question,
  });

  const effects = await processEvent(prisma, {
    workflowId: task.workflowId,
    type: event.type,
    payload: event.payload as Record<string, unknown>,
  });

  await executeSideEffects(effects);

  broadcastEvent(task.workflowId, {
    id: event.id,
    workflowId: task.workflowId,
    type: event.type,
    payload: event.payload as Record<string, unknown>,
    sequence: event.sequence,
    createdAt: event.createdAt.toISOString(),
  });

  return c.json({ questionId: agentQuestion.id }, 201);
});

/**
 * POST /api/callbacks/complete - Agent reports task completion
 */
callbacks.post("/api/callbacks/complete", async (c) => {
  const body = await c.req.json<{
    taskId: string;
  }>();

  const task = await prisma.task.findUnique({ where: { id: body.taskId } });
  if (!task) {
    return c.json({ error: "Task not found" }, 404);
  }

  const event = await appendEvent(prisma, task.workflowId, {
    type: EventType.TaskCompleted,
    taskId: body.taskId,
    workflowId: task.workflowId,
  });

  const effects = await processEvent(prisma, {
    workflowId: task.workflowId,
    type: event.type,
    payload: event.payload as Record<string, unknown>,
  });

  await executeSideEffects(effects);

  // Check if all tasks are done
  await checkWorkflowCompletion(prisma, task.workflowId);

  broadcastEvent(task.workflowId, {
    id: event.id,
    workflowId: task.workflowId,
    type: event.type,
    payload: event.payload as Record<string, unknown>,
    sequence: event.sequence,
    createdAt: event.createdAt.toISOString(),
  });

  return c.json({ ok: true });
});

export default callbacks;
