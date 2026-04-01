import { Hono } from "hono";
import { prisma } from "../db/client";

const templates = new Hono();

/**
 * POST /api/templates - Create a new agent template
 */
templates.post("/api/templates", async (c) => {
  const body = await c.req.json<{
    name: string;
    description?: string;
    baseImage?: string;
    mcpTools?: string[];
    systemPrompt?: string;
    defaultGates?: Record<string, unknown>;
    resources?: Record<string, unknown>;
  }>();

  const template = await prisma.agentTemplate.create({
    data: {
      name: body.name,
      description: body.description ?? "",
      baseImage: body.baseImage ?? "bees-agent:latest",
      mcpTools: body.mcpTools ?? [],
      systemPrompt: body.systemPrompt ?? "",
      defaultGates: body.defaultGates ?? [],
      resources: body.resources ?? {},
    },
  });

  return c.json(template, 201);
});

/**
 * GET /api/templates - List all templates
 */
templates.get("/api/templates", async (c) => {
  const items = await prisma.agentTemplate.findMany({
    orderBy: { createdAt: "desc" },
  });

  return c.json(items);
});

/**
 * GET /api/templates/:id - Get template by ID
 */
templates.get("/api/templates/:id", async (c) => {
  const id = c.req.param("id");

  const template = await prisma.agentTemplate.findUnique({
    where: { id },
  });

  if (!template) {
    return c.json({ error: "Template not found" }, 404);
  }

  return c.json(template);
});

/**
 * PUT /api/templates/:id - Update template
 */
templates.put("/api/templates/:id", async (c) => {
  const id = c.req.param("id");
  const body = await c.req.json<{
    name?: string;
    description?: string;
    baseImage?: string;
    mcpTools?: string[];
    systemPrompt?: string;
    defaultGates?: Record<string, unknown>;
    resources?: Record<string, unknown>;
  }>();

  const existing = await prisma.agentTemplate.findUnique({ where: { id } });
  if (!existing) {
    return c.json({ error: "Template not found" }, 404);
  }

  const template = await prisma.agentTemplate.update({
    where: { id },
    data: {
      ...(body.name !== undefined && { name: body.name }),
      ...(body.description !== undefined && { description: body.description }),
      ...(body.baseImage !== undefined && { baseImage: body.baseImage }),
      ...(body.mcpTools !== undefined && { mcpTools: body.mcpTools }),
      ...(body.systemPrompt !== undefined && { systemPrompt: body.systemPrompt }),
      ...(body.defaultGates !== undefined && { defaultGates: body.defaultGates }),
      ...(body.resources !== undefined && { resources: body.resources }),
    },
  });

  return c.json(template);
});

/**
 * DELETE /api/templates/:id - Delete template
 */
templates.delete("/api/templates/:id", async (c) => {
  const id = c.req.param("id");

  const existing = await prisma.agentTemplate.findUnique({ where: { id } });
  if (!existing) {
    return c.json({ error: "Template not found" }, 404);
  }

  await prisma.agentTemplate.delete({ where: { id } });

  return c.json({ ok: true });
});

export default templates;
