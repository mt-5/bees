import type { PrismaClient } from "@prisma/client";

// ── Job type constants ──────────────────────────────────────────────────────

export const SPAWN_AGENT = "spawn-agent";
export const CHECK_TIMEOUT = "check-timeout";
export const CHECK_IDLE = "check-idle";
export const CLEANUP_CONTAINER = "cleanup-container";

// ── Job payload types ───────────────────────────────────────────────────────

export interface SpawnAgentPayload {
  taskId: string;
  workflowId: string;
}

export interface CheckTimeoutPayload {
  agentId: string;
  taskId: string;
}

export interface CheckIdlePayload {
  agentId: string;
}

export interface CleanupContainerPayload {
  containerId: string;
  agentId: string;
}

// ── Placeholder handlers ────────────────────────────────────────────────────

function handleSpawnAgent(payload: SpawnAgentPayload) {
  console.log(`[jobs] SPAWN_AGENT: would spawn agent for task=${payload.taskId} workflow=${payload.workflowId}`);
}

function handleCheckTimeout(payload: CheckTimeoutPayload) {
  console.log(`[jobs] CHECK_TIMEOUT: would check timeout for agent=${payload.agentId} task=${payload.taskId}`);
}

function handleCheckIdle(payload: CheckIdlePayload) {
  console.log(`[jobs] CHECK_IDLE: would check idle status for agent=${payload.agentId}`);
}

function handleCleanupContainer(payload: CleanupContainerPayload) {
  console.log(`[jobs] CLEANUP_CONTAINER: would clean up container=${payload.containerId} for agent=${payload.agentId}`);
}

// ── Initialization ──────────────────────────────────────────────────────────

/**
 * Initialize the job queue.
 *
 * NOTE: Actual pgBoss integration requires the `pg-boss` package.
 * This placeholder registers handlers and logs what they would do.
 * Replace with real pgBoss setup when ready:
 *
 *   import PgBoss from "pg-boss";
 *   const boss = new PgBoss(databaseUrl);
 *   await boss.start();
 *   await boss.work(SPAWN_AGENT, handler);
 */
export async function initJobQueue(_prisma: PrismaClient) {
  console.log("[jobs] Job queue initialized (placeholder mode)");
  console.log(`[jobs] Registered job types: ${SPAWN_AGENT}, ${CHECK_TIMEOUT}, ${CHECK_IDLE}, ${CLEANUP_CONTAINER}`);

  // In production, register handlers with pgBoss:
  // await boss.work(SPAWN_AGENT, (job) => handleSpawnAgent(job.data));
  // await boss.work(CHECK_TIMEOUT, (job) => handleCheckTimeout(job.data));
  // await boss.work(CHECK_IDLE, (job) => handleCheckIdle(job.data));
  // await boss.work(CLEANUP_CONTAINER, (job) => handleCleanupContainer(job.data));
}

/**
 * Enqueue a job (placeholder - logs instead of actually queuing).
 */
export async function enqueueJob(jobType: string, payload: Record<string, unknown>) {
  console.log(`[jobs] Would enqueue ${jobType}:`, payload);

  // In production:
  // await boss.send(jobType, payload);
}
