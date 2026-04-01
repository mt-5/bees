import { Hono } from "hono";
import { EventType } from "@bees/shared";
import { prisma } from "../db/client";
import { appendEvent } from "../engine/events";
import { processEvent } from "../engine/state-machine";
import { executeSideEffects } from "../engine/notifier";

const tasks = new Hono();

/**
 * GET /api/tasks/:id - Get task with agent, gates, questions
 */
tasks.get("/api/tasks/:id", async (c) => {
  const id = c.req.param("id");

  const task = await prisma.task.findUnique({
    where: { id },
    include: {
      agent: true,
      gates: true,
      questions: {
        orderBy: { createdAt: "asc" },
      },
    },
  });

  if (!task) {
    return c.json({ error: "Task not found" }, 404);
  }

  return c.json(task);
});

/**
 * GET /api/tasks/:id/questions - Get all questions for a task
 */
tasks.get("/api/tasks/:id/questions", async (c) => {
  const id = c.req.param("id");

  const task = await prisma.task.findUnique({ where: { id } });
  if (!task) {
    return c.json({ error: "Task not found" }, 404);
  }

  const taskQuestions = await prisma.agentQuestion.findMany({
    where: { taskId: id },
    orderBy: { createdAt: "asc" },
  });

  return c.json(taskQuestions);
});

/**
 * POST /api/tasks/:id/answer - Answer an agent question
 */
tasks.post("/api/tasks/:id/answer", async (c) => {
  const id = c.req.param("id");
  const body = await c.req.json<{
    questionId: string;
    answer: string;
  }>();

  const task = await prisma.task.findUnique({ where: { id } });
  if (!task) {
    return c.json({ error: "Task not found" }, 404);
  }

  const question = await prisma.agentQuestion.findUnique({
    where: { id: body.questionId },
  });
  if (!question) {
    return c.json({ error: "Question not found" }, 404);
  }

  const event = await appendEvent(prisma, task.workflowId, {
    type: EventType.AgentAnswer,
    questionId: body.questionId,
    taskId: id,
    answer: body.answer,
  });

  const effects = await processEvent(prisma, {
    workflowId: task.workflowId,
    type: event.type,
    payload: event.payload as Record<string, unknown>,
  });

  await executeSideEffects(effects);

  return c.json({ ok: true });
});

export default tasks;
