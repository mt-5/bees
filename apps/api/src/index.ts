import { Hono } from "hono";
import { cors } from "hono/cors";
import { prisma } from "./db/client";
import { initWebSocketHub, upgradeWebSocket, websocketHandler } from "./ws/hub";
import { initJobQueue } from "./jobs/queue";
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

// Initialize async subsystems
(async () => {
  await initWebSocketHub(server);
  await initJobQueue(prisma);
  console.log(`API server running on http://localhost:${port}`);
})();
