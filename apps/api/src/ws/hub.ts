import type { Server as BunServer, ServerWebSocket } from "bun";
import { PrismaClient } from "@prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";
import type { ClientMessage, ServerMessage } from "@bees/shared";
import { CHANNEL } from "../engine/events";

interface ClientData {
  workflowId: string | null;
}

const clients = new Set<ServerWebSocket<ClientData>>();

/** Dedicated Prisma client for the persistent LISTEN connection. */
let listenerPrisma: PrismaClient | null = null;
let pollIntervalHandle: ReturnType<typeof setInterval> | null = null;

/**
 * Send a typed server message to a WebSocket client.
 */
function send(ws: ServerWebSocket<ClientData>, msg: ServerMessage) {
  ws.send(JSON.stringify(msg));
}

/**
 * Broadcast an event to all clients subscribed to a given workflow.
 */
export function broadcastEvent(
  workflowId: string,
  event: { id: string; workflowId: string; type: string; payload: Record<string, unknown>; sequence: number; createdAt: string }
) {
  const msg: ServerMessage = {
    type: "event_broadcast",
    event,
  };
  const data = JSON.stringify(msg);

  for (const ws of clients) {
    if (ws.data.workflowId === workflowId) {
      ws.send(data);
    }
  }
}

/**
 * Start PG LISTEN on the bees_events channel.
 * Uses a raw SQL approach with a dedicated Prisma client that holds
 * a persistent connection for LISTEN/NOTIFY.
 *
 * NOTE: Prisma does not surface async PG notifications to the application layer.
 * The LISTEN is established so the connection is ready for when we migrate to the
 * raw 'pg' driver. In the meantime, broadcastEvent() is called directly from
 * route handlers as the primary delivery path for real-time updates.
 */
async function startPgListener() {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error("DATABASE_URL is not set");
  const adapter = new PrismaPg({ connectionString: url });
  listenerPrisma = new PrismaClient({ adapter });

  // Establish LISTEN on the channel
  await listenerPrisma.$executeRawUnsafe(`LISTEN ${CHANNEL}`);

  // Periodic keepalive query to maintain the LISTEN connection.
  // When migrated to raw 'pg', this will be replaced with the client's
  // native notification callback.
  pollIntervalHandle = setInterval(async () => {
    try {
      await listenerPrisma?.$queryRawUnsafe("SELECT 1");
    } catch (err) {
      console.error("[ws/hub] PG LISTEN keepalive error:", err);
    }
  }, 30_000);

  console.log(`[ws/hub] Listening on PG channel: ${CHANNEL}`);
}

/**
 * WebSocket handler configuration for Bun.serve({ websocket }).
 */
export const websocketHandler = {
  open(ws: ServerWebSocket<ClientData>) {
    clients.add(ws);
    send(ws, { type: "connection_ack" });
    console.log(`[ws/hub] Client connected (total: ${clients.size})`);
  },

  message(ws: ServerWebSocket<ClientData>, message: string | Buffer) {
    try {
      const raw = typeof message === "string" ? message : message.toString();
      const msg: ClientMessage = JSON.parse(raw);

      switch (msg.type) {
        case "subscribe_workflow":
          ws.data.workflowId = msg.workflowId;
          console.log(`[ws/hub] Client subscribed to workflow: ${msg.workflowId}`);
          break;

        case "unsubscribe_workflow":
          ws.data.workflowId = null;
          console.log("[ws/hub] Client unsubscribed from workflow");
          break;

        case "ping":
          ws.send(JSON.stringify({ type: "pong" }));
          break;

        default:
          send(ws, { type: "error", message: `Unknown message type: ${(msg as any).type}` });
      }
    } catch (err) {
      console.error("[ws/hub] Failed to parse client message:", err);
      send(ws, { type: "error", message: "Invalid message format" });
    }
  },

  close(ws: ServerWebSocket<ClientData>) {
    clients.delete(ws);
    console.log(`[ws/hub] Client disconnected (total: ${clients.size})`);
  },
};

/**
 * Initialize the WebSocket hub and start PG LISTEN.
 * Call this after Bun.serve() has started.
 */
export async function initWebSocketHub(_server: BunServer<ClientData>) {
  await startPgListener();
  console.log("[ws/hub] WebSocket hub initialized");
}

/**
 * Upgrade an HTTP request to a WebSocket connection.
 * Returns true if the request was upgraded, false otherwise.
 */
export function upgradeWebSocket(server: BunServer<ClientData>, req: Request): boolean {
  const url = new URL(req.url);
  if (url.pathname === "/ws") {
    const success = server.upgrade(req, {
      data: { workflowId: null },
    });
    return success;
  }
  return false;
}
