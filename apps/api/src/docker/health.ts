import Docker from "dockerode";
import { prisma } from "../db/client";
import { appendEvent } from "../engine/events";
import { processEvent } from "../engine/state-machine";
import { executeSideEffects } from "../engine/notifier";
import { EventType } from "@bees/shared";

const docker = new Docker();

const HEALTH_CHECK_INTERVAL_MS = Number(
  process.env.BEES_HEALTH_CHECK_INTERVAL_MS ?? 30_000
);

let healthInterval: ReturnType<typeof setInterval> | null = null;

/**
 * Check whether a specific container is running.
 */
export async function checkContainerHealth(
  containerId: string
): Promise<{ running: boolean; status: string; exitCode?: number }> {
  try {
    const container = docker.getContainer(containerId);
    const info = await container.inspect();
    const state = info.State;

    return {
      running: state.Running,
      status: state.Status,
      exitCode: state.ExitCode,
    };
  } catch (err: any) {
    if (err.statusCode === 404) {
      return { running: false, status: "removed" };
    }
    throw err;
  }
}

/**
 * Start the periodic health monitor that checks all active agent containers.
 * On crash detection, updates agent status and emits a task.failed event.
 */
export function startHealthMonitor(): void {
  if (healthInterval) {
    console.warn("[health] Monitor already running");
    return;
  }

  console.log(
    `[health] Starting health monitor (interval: ${HEALTH_CHECK_INTERVAL_MS}ms)`
  );

  healthInterval = setInterval(async () => {
    try {
      await checkAllAgents();
    } catch (err) {
      console.error("[health] Monitor tick error:", err);
    }
  }, HEALTH_CHECK_INTERVAL_MS);
}

/**
 * Stop the health monitor.
 */
export function stopHealthMonitor(): void {
  if (healthInterval) {
    clearInterval(healthInterval);
    healthInterval = null;
    console.log("[health] Monitor stopped");
  }
}

/**
 * Check all agents that are in a running state and have a container ID.
 */
async function checkAllAgents(): Promise<void> {
  const activeAgents = await prisma.agent.findMany({
    where: {
      status: { in: ["starting", "running"] },
      containerId: { not: null },
    },
    include: {
      task: true,
    },
  });

  for (const agent of activeAgents) {
    if (!agent.containerId) continue;

    try {
      const health = await checkContainerHealth(agent.containerId);

      if (!health.running) {
        console.log(
          `[health] Agent ${agent.id} container is ${health.status} (exit: ${health.exitCode})`
        );

        // Update agent status to failed
        await prisma.agent.update({
          where: { id: agent.id },
          data: { status: "failed" },
        });

        // Emit task.failed event if the agent had an associated task
        if (agent.task) {
          const event = await appendEvent(prisma, agent.task.workflowId, {
            type: EventType.TaskFailed,
            taskId: agent.task.id,
            workflowId: agent.task.workflowId,
            error: `Agent container crashed (status: ${health.status}, exit code: ${health.exitCode ?? "unknown"})`,
          });

          const effects = await processEvent(prisma, {
            workflowId: agent.task.workflowId,
            type: event.type,
            payload: event.payload as Record<string, unknown>,
          });

          await executeSideEffects(effects);
        }
      }
    } catch (err) {
      console.error(
        `[health] Failed to check agent ${agent.id}:`,
        err
      );
    }
  }
}
