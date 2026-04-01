import { mkdir, rm } from "node:fs/promises";
import { existsSync } from "node:fs";
import { join } from "node:path";

const SESSIONS_BASE_DIR =
  process.env.BEES_SESSIONS_DIR ?? "/tmp/bees-sessions";

/**
 * Get the session volume path for a given agent.
 */
function getSessionPath(agentId: string): string {
  // Sanitize agentId to prevent path traversal
  const safeId = agentId.replace(/[^a-zA-Z0-9_-]/g, "_");
  return join(SESSIONS_BASE_DIR, safeId);
}

/**
 * Create a session directory for the given agent.
 * Returns the absolute path to the created directory.
 */
export async function createSessionVolume(agentId: string): Promise<string> {
  const sessionPath = getSessionPath(agentId);
  await mkdir(sessionPath, { recursive: true });
  return sessionPath;
}

/**
 * Remove the session directory for the given agent.
 */
export async function cleanupSessionVolume(agentId: string): Promise<void> {
  const sessionPath = getSessionPath(agentId);
  if (existsSync(sessionPath)) {
    await rm(sessionPath, { recursive: true, force: true });
  }
}

/**
 * Check whether a session volume exists for the given agent.
 */
export function sessionVolumeExists(agentId: string): boolean {
  return existsSync(getSessionPath(agentId));
}
