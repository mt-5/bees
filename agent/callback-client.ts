/**
 * Lightweight callback client for reporting agent status to the Bees orchestrator.
 * Uses native fetch (available in Bun and Node 20+).
 *
 * All functions read connection details from environment variables:
 *   BEES_CALLBACK_URL - Base URL of the orchestrator API
 *   BEES_TASK_ID      - Current task ID
 *   BEES_AGENT_ID     - Current agent ID
 */

function getEnv(name: string): string {
  const value = process.env[name];
  if (!value) {
    throw new Error(`Missing required environment variable: ${name}`);
  }
  return value;
}

function getBaseUrl(): string {
  return getEnv("BEES_CALLBACK_URL");
}

function getTaskId(): string {
  return getEnv("BEES_TASK_ID");
}

function getAgentId(): string {
  return getEnv("BEES_AGENT_ID");
}

async function postCallback(
  endpoint: string,
  body: Record<string, unknown>
): Promise<{ ok: boolean; data?: unknown; error?: string }> {
  const url = `${getBaseUrl()}/api/callbacks/${endpoint}`;

  try {
    const response = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });

    const data = await response.json();

    if (!response.ok) {
      console.error(
        `[callback-client] ${endpoint} failed (${response.status}):`,
        data
      );
      return { ok: false, error: `HTTP ${response.status}` };
    }

    return { ok: true, data };
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    console.error(`[callback-client] ${endpoint} error:`, message);
    return { ok: false, error: message };
  }
}

/**
 * Report a status change for the current agent.
 */
export async function reportStatus(status: string) {
  return postCallback("status", {
    agentId: getAgentId(),
    taskId: getTaskId(),
    status,
  });
}

/**
 * Report a log entry from the agent.
 */
export async function reportLog(message: string, level: string = "info") {
  return postCallback("log", {
    agentId: getAgentId(),
    taskId: getTaskId(),
    message,
    level,
  });
}

/**
 * Report a gate (approval checkpoint) request.
 */
export async function reportGate(
  gateType: string,
  payload: Record<string, unknown>
) {
  return postCallback("gate", {
    taskId: getTaskId(),
    gateType,
    payload,
  });
}

/**
 * Report a question that needs user input.
 */
export async function reportQuestion(question: string) {
  return postCallback("question", {
    taskId: getTaskId(),
    question,
  });
}

/**
 * Report task completion.
 */
export async function reportComplete() {
  return postCallback("complete", {
    taskId: getTaskId(),
  });
}

// Allow direct execution via CLI for use from shell scripts
if (import.meta.main || process.argv[1]?.endsWith("callback-client.ts")) {
  const [action, ...args] = process.argv.slice(2);

  const actions: Record<string, () => Promise<unknown>> = {
    status: () => reportStatus(args[0] ?? "unknown"),
    log: () => reportLog(args[0] ?? "", args[1] ?? "info"),
    gate: () => reportGate(args[0] ?? "unknown", JSON.parse(args[1] ?? "{}")),
    question: () => reportQuestion(args[0] ?? ""),
    complete: () => reportComplete(),
  };

  if (action && actions[action]) {
    actions[action]()
      .then((result) => console.log(JSON.stringify(result)))
      .catch((err) => {
        console.error(err);
        process.exit(1);
      });
  } else {
    console.error(
      `Usage: callback-client.ts <${Object.keys(actions).join("|")}> [args...]`
    );
    process.exit(1);
  }
}
