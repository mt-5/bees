import { PrismaClient } from "@prisma/client";
import { EventType } from "@bees/shared";
import type { SideEffect } from "./state-machine";
import { appendEvent } from "./events";

// Default from .env, can be overridden
const MAX_CONCURRENT_AGENTS = parseInt(
  process.env.MAX_CONCURRENT_AGENTS ?? "5",
  10
);

/**
 * Check all pending tasks in a workflow and queue those whose dependencies are met.
 * Respects maxConcurrentAgents limit.
 * Returns side effects for tasks that were queued.
 */
export async function scheduleTasks(
  prisma: PrismaClient,
  workflowId: string
): Promise<SideEffect[]> {
  const effects: SideEffect[] = [];

  // Get all tasks for this workflow
  const tasks = await prisma.task.findMany({
    where: { workflowId },
    select: {
      id: true,
      status: true,
      dependsOn: true,
      order: true,
    },
    orderBy: { order: "asc" },
  });

  // Build a set of completed task IDs
  const completedIds = new Set(
    tasks.filter((t) => t.status === "COMPLETED").map((t) => t.id)
  );

  // Count currently active agents (QUEUED or RUNNING)
  const activeCount = tasks.filter(
    (t) => t.status === "QUEUED" || t.status === "RUNNING"
  ).length;

  let slotsAvailable = MAX_CONCURRENT_AGENTS - activeCount;

  // Find pending tasks whose dependencies are all completed
  const readyTasks = tasks.filter((t) => {
    if (t.status !== "PENDING") return false;
    // All dependencies must be completed
    return t.dependsOn.every((depId) => completedIds.has(depId));
  });

  // Queue tasks up to the available slots
  for (const task of readyTasks) {
    if (slotsAvailable <= 0) break;

    await appendEvent(prisma, workflowId, {
      type: EventType.TaskQueued,
      taskId: task.id,
      workflowId,
    });

    effects.push({
      type: "spawn_agent",
      payload: { taskId: task.id, workflowId },
    });

    slotsAvailable--;
  }

  return effects;
}

/**
 * Topological sort of tasks based on dependsOn edges.
 * Returns task IDs in execution order.
 * Throws if there's a cycle.
 */
export function topologicalSort(
  tasks: Array<{ id: string; dependsOn: string[] }>
): string[] {
  const inDegree = new Map<string, number>();
  const adjacency = new Map<string, string[]>();
  const allIds = new Set<string>();

  // Initialize
  for (const task of tasks) {
    allIds.add(task.id);
    inDegree.set(task.id, task.dependsOn.length);
    for (const dep of task.dependsOn) {
      if (!adjacency.has(dep)) adjacency.set(dep, []);
      adjacency.get(dep)!.push(task.id);
    }
  }

  // Start with tasks that have no dependencies
  const queue: string[] = [];
  for (const id of allIds) {
    if ((inDegree.get(id) ?? 0) === 0) {
      queue.push(id);
    }
  }

  const sorted: string[] = [];
  while (queue.length > 0) {
    const current = queue.shift()!;
    sorted.push(current);

    for (const neighbor of adjacency.get(current) ?? []) {
      const newDegree = (inDegree.get(neighbor) ?? 1) - 1;
      inDegree.set(neighbor, newDegree);
      if (newDegree === 0) {
        queue.push(neighbor);
      }
    }
  }

  if (sorted.length !== allIds.size) {
    throw new Error(
      `Cycle detected in task dependency graph. Sorted ${sorted.length} of ${allIds.size} tasks.`
    );
  }

  return sorted;
}
