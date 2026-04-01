import { PrismaClient } from "@prisma/client";
import type { EventPayload } from "@bees/shared";

const CHANNEL = "bees_events";

/**
 * Append an event to the event log and fire PG NOTIFY.
 * Returns the created event record.
 */
export async function appendEvent(
  prisma: PrismaClient,
  workflowId: string,
  payload: EventPayload
) {
  // Get next sequence number for this workflow
  const lastEvent = await prisma.event.findFirst({
    where: { workflowId },
    orderBy: { sequence: "desc" },
    select: { sequence: true },
  });
  const sequence = (lastEvent?.sequence ?? 0) + 1;

  const event = await prisma.event.create({
    data: {
      workflowId,
      type: payload.type,
      payload: payload as unknown as Record<string, unknown>,
      sequence,
    },
  });

  // Fire PG NOTIFY so WebSocket hub can broadcast
  const notification = JSON.stringify({
    eventId: event.id,
    workflowId,
    type: payload.type,
    payload,
    sequence,
  });
  await prisma.$executeRawUnsafe(
    `SELECT pg_notify('${CHANNEL}', $1)`,
    notification
  );

  return event;
}

/**
 * Replay all events for a workflow in sequence order.
 * Returns events sorted by sequence ascending.
 */
export async function replayEvents(prisma: PrismaClient, workflowId: string) {
  return prisma.event.findMany({
    where: { workflowId },
    orderBy: { sequence: "asc" },
  });
}

/**
 * Replay all events across all active workflows.
 * Used on server startup to rebuild in-memory state.
 */
export async function replayAllEvents(prisma: PrismaClient) {
  return prisma.event.findMany({
    orderBy: [{ workflowId: "asc" }, { sequence: "asc" }],
  });
}

export { CHANNEL };
