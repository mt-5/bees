import Docker from "dockerode";
import { createSessionVolume, cleanupSessionVolume } from "./volumes";
import { generateBranchName } from "../integrations/github";

const docker = new Docker();

const BEES_AGENT_IMAGE = process.env.BEES_AGENT_IMAGE ?? "bees-agent:latest";
const BEES_CALLBACK_URL =
  process.env.BEES_CALLBACK_URL ?? "http://host.docker.internal:3001";

export interface AgentContainerConfig {
  /** Docker image override (defaults to BEES_AGENT_IMAGE env) */
  image?: string;
  /** Git repository URL to clone */
  repoUrl: string;
  /** Branch name to create/checkout — if omitted, generated from workflow/task info */
  branch?: string;
  /** Base branch to branch from (defaults to "main") */
  baseBranch?: string;
  /** Workflow ID (used for branch name generation) */
  workflowId: string;
  /** Task name (used for branch name slug) */
  taskName: string;
  /** Task context passed as JSON to the agent */
  taskContext: Record<string, unknown>;
  /** Execution mode: one_shot or guided */
  mode?: "one_shot" | "guided";
  /** Resource limits */
  resources?: {
    memoryMb?: number;
    cpus?: number;
  };
  /** Optional path to a CLAUDE.md to mount into the container */
  claudeMdPath?: string;
}

/**
 * Create and start an agent container for the given task.
 */
export async function createAgentContainer(
  taskId: string,
  agentId: string,
  config: AgentContainerConfig
): Promise<{ containerId: string; branch: string }> {
  const image = config.image ?? BEES_AGENT_IMAGE;
  const sessionDir = await createSessionVolume(agentId);

  // Generate the branch name using the bees convention, or use the one provided
  const branch =
    config.branch ??
    generateBranchName(config.workflowId, taskId, config.taskName);

  const baseBranch = config.baseBranch ?? "main";

  const env = [
    `BEES_CALLBACK_URL=${BEES_CALLBACK_URL}`,
    `BEES_TASK_ID=${taskId}`,
    `BEES_AGENT_ID=${agentId}`,
    `BEES_GIT_REPO=${config.repoUrl}`,
    `BEES_GIT_BRANCH=${branch}`,
    `BEES_GIT_BASE_BRANCH=${baseBranch}`,
    `BEES_TASK_MODE=${config.mode ?? "one_shot"}`,
    `BEES_TASK_CONTEXT=${JSON.stringify(config.taskContext)}`,
  ];

  // Pass through ANTHROPIC_API_KEY if available
  if (process.env.ANTHROPIC_API_KEY) {
    env.push(`ANTHROPIC_API_KEY=${process.env.ANTHROPIC_API_KEY}`);
  }

  const binds: string[] = [
    // Session persistence volume
    `${sessionDir}:/bees/session:rw`,
  ];

  // Mount ~/.claude read-only for auth credentials
  const homeDir = process.env.HOME ?? "/root";
  const claudeDir = `${homeDir}/.claude`;
  binds.push(`${claudeDir}:/root/.claude:ro`);

  // Optionally mount a custom CLAUDE.md
  if (config.claudeMdPath) {
    binds.push(`${config.claudeMdPath}:/bees/claude.md:ro`);
  }

  const memoryBytes = (config.resources?.memoryMb ?? 2048) * 1024 * 1024;
  const nanoCpus = (config.resources?.cpus ?? 2) * 1e9;

  const container = await docker.createContainer({
    Image: image,
    name: `bees-agent-${agentId}`,
    Env: env,
    HostConfig: {
      Binds: binds,
      Memory: memoryBytes,
      NanoCpus: nanoCpus,
      // Allow access to host network for callback URL
      ExtraHosts: ["host.docker.internal:host-gateway"],
    },
    Labels: {
      "bees.task-id": taskId,
      "bees.agent-id": agentId,
    },
  });

  await container.start();

  return { containerId: container.id, branch };
}

/**
 * Stop a running agent container.
 */
export async function stopContainer(containerId: string): Promise<void> {
  const container = docker.getContainer(containerId);
  try {
    await container.stop({ t: 10 });
  } catch (err: any) {
    // Container might already be stopped
    if (err.statusCode !== 304) {
      throw err;
    }
  }
}

/**
 * Remove an agent container and clean up its session volume.
 */
export async function removeContainer(
  containerId: string,
  agentId?: string
): Promise<void> {
  const container = docker.getContainer(containerId);
  try {
    await container.remove({ force: true });
  } catch (err: any) {
    if (err.statusCode !== 404) {
      throw err;
    }
  }

  if (agentId) {
    await cleanupSessionVolume(agentId);
  }
}

/**
 * Get logs from an agent container as a readable stream.
 */
export async function getContainerLogs(
  containerId: string,
  opts?: { tail?: number; follow?: boolean }
): Promise<NodeJS.ReadableStream> {
  const container = docker.getContainer(containerId);
  const stream = await container.logs({
    stdout: true,
    stderr: true,
    follow: opts?.follow ?? false,
    tail: opts?.tail ?? 200,
  });

  return stream as unknown as NodeJS.ReadableStream;
}
