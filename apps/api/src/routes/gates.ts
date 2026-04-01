import { Hono } from "hono";
import { EventType } from "@bees/shared";
import { prisma } from "../db/client";
import { appendEvent } from "../engine/events";
import { processEvent } from "../engine/state-machine";
import { executeSideEffects } from "../engine/notifier";
import { broadcastEvent } from "../ws/hub";

const gates = new Hono();

/**
 * GET /api/gates/pending - List all pending/waiting gates
 */
gates.get("/api/gates/pending", async (c) => {
  const items = await prisma.gate.findMany({
    where: {
      status: { in: ["PENDING", "WAITING"] },
    },
    include: {
      task: {
        select: {
          id: true,
          name: true,
          workflowId: true,
          workflow: { select: { id: true, name: true } },
        },
      },
    },
    orderBy: { task: { createdAt: "asc" } },
  });

  return c.json(items);
});

/**
 * POST /api/gates/:id/approve - Approve a gate
 */
gates.post("/api/gates/:id/approve", async (c) => {
  const id = c.req.param("id");
  const body = await c.req.json<{
    resolution?: Record<string, unknown>;
  }>();

  const gate = await prisma.gate.findUnique({
    where: { id },
    include: { task: true },
  });

  if (!gate) {
    return c.json({ error: "Gate not found" }, 404);
  }

  if (gate.status !== "WAITING" && gate.status !== "PENDING") {
    return c.json({ error: `Gate already resolved: ${gate.status}` }, 400);
  }

  const event = await appendEvent(prisma, gate.task.workflowId, {
    type: EventType.GateApproved,
    gateId: id,
    taskId: gate.taskId,
    resolution: body.resolution ?? {},
  });

  const effects = await processEvent(prisma, {
    workflowId: gate.task.workflowId,
    type: event.type,
    payload: event.payload as Record<string, unknown>,
  });

  await executeSideEffects(effects);

  broadcastEvent(gate.task.workflowId, {
    id: event.id,
    workflowId: gate.task.workflowId,
    type: event.type,
    payload: event.payload as Record<string, unknown>,
    sequence: event.sequence,
    createdAt: event.createdAt.toISOString(),
  });

  return c.json({ ok: true });
});

/**
 * POST /api/gates/:id/reject - Reject a gate
 */
gates.post("/api/gates/:id/reject", async (c) => {
  const id = c.req.param("id");
  const body = await c.req.json<{
    resolution: Record<string, unknown>;
  }>();

  const gate = await prisma.gate.findUnique({
    where: { id },
    include: { task: true },
  });

  if (!gate) {
    return c.json({ error: "Gate not found" }, 404);
  }

  if (gate.status !== "WAITING" && gate.status !== "PENDING") {
    return c.json({ error: `Gate already resolved: ${gate.status}` }, 400);
  }

  const event = await appendEvent(prisma, gate.task.workflowId, {
    type: EventType.GateRejected,
    gateId: id,
    taskId: gate.taskId,
    resolution: body.resolution,
  });

  const effects = await processEvent(prisma, {
    workflowId: gate.task.workflowId,
    type: event.type,
    payload: event.payload as Record<string, unknown>,
  });

  await executeSideEffects(effects);

  broadcastEvent(gate.task.workflowId, {
    id: event.id,
    workflowId: gate.task.workflowId,
    type: event.type,
    payload: event.payload as Record<string, unknown>,
    sequence: event.sequence,
    createdAt: event.createdAt.toISOString(),
  });

  return c.json({ ok: true });
});

export default gates;
