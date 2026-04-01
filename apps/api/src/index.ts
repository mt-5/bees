import { Hono } from "hono";
import { cors } from "hono/cors";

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

export default app;

const port = Number(process.env.PORT) || 3001;

Bun.serve({
  fetch: app.fetch,
  port,
});

console.log(`API server running on http://localhost:${port}`);
