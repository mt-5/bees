/**
 * AI-powered task decomposition using Claude Code CLI.
 *
 * Calls `claude -p` as a subprocess (the user has a Claude Code subscription,
 * so no API keys are needed) and parses the structured JSON response.
 */

import type { JiraTicket } from "../integrations/jira";

export interface DecomposedTask {
  name: string;
  dependsOn: string[];
  mode: "ONE_SHOT" | "GUIDED";
  context: Record<string, unknown>;
  templateName: string;
}

// ---------------------------------------------------------------------------
// Public API
// ---------------------------------------------------------------------------

/**
 * Decompose a Jira ticket into parallel development tasks.
 */
export async function decomposeTicket(
  ticketData: JiraTicket,
  templates?: { backend?: string; frontend?: string; tests?: string }
): Promise<DecomposedTask[]> {
  const agentTemplates = {
    backend: templates?.backend ?? "backend-kotlin",
    frontend: templates?.frontend ?? "frontend-vue",
    tests: templates?.tests ?? "e2e-cypress",
  };

  const prompt = buildPrompt(
    `Jira ticket ${ticketData.key}: ${ticketData.summary}

Description:
${ticketData.description}

Acceptance Criteria:
${ticketData.acceptanceCriteria || "(none provided)"}

Existing subtasks:
${ticketData.subtasks.length > 0 ? ticketData.subtasks.map((s) => `- ${s.key}: ${s.summary}`).join("\n") : "(none)"}

Labels: ${ticketData.labels.join(", ") || "(none)"}
Priority: ${ticketData.priority}`,
    agentTemplates
  );

  return runDecomposition(prompt);
}

/**
 * Decompose a manual text description into development tasks.
 */
export async function decomposeManual(
  description: string
): Promise<DecomposedTask[]> {
  const agentTemplates = {
    backend: "backend-kotlin",
    frontend: "frontend-vue",
    tests: "e2e-cypress",
  };

  const prompt = buildPrompt(
    `Task description:\n${description}`,
    agentTemplates
  );

  return runDecomposition(prompt);
}

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

function buildPrompt(
  ticketBlock: string,
  agentTemplates: { backend: string; frontend: string; tests: string }
): string {
  return `You are a senior engineering lead. Analyze the following ticket and decompose it into concrete, parallelisable development tasks.

${ticketBlock}

Available agent templates:
- "${agentTemplates.backend}" — for backend / Kotlin / API work
- "${agentTemplates.frontend}" — for frontend / Vue / UI work
- "${agentTemplates.tests}" — for end-to-end / Cypress tests

Rules:
1. Break the ticket into the smallest set of tasks that can run in PARALLEL.
2. Minimise file overlap between tasks to avoid merge conflicts.
3. Define dependencies only where strictly necessary (use task names as references).
4. For each task choose a mode:
   - "ONE_SHOT" — straightforward, can be completed in a single agent run.
   - "GUIDED" — complex, needs human checkpoints / review gates.
5. Assign one of the agent templates above to each task.

Respond with ONLY a JSON array (no markdown, no explanation). Each element:
{
  "name": "short task name",
  "dependsOn": ["other task name if dependent, or empty array"],
  "mode": "ONE_SHOT" | "GUIDED",
  "context": { "files": ["relevant/file/paths"], "notes": "..." },
  "templateName": "agent-template-name"
}`;
}

async function runDecomposition(prompt: string): Promise<DecomposedTask[]> {
  try {
    const proc = Bun.spawn(["claude", "-p", prompt], {
      stdout: "pipe",
      stderr: "pipe",
    });

    const stdout = await new Response(proc.stdout).text();
    const stderr = await new Response(proc.stderr).text();
    const exitCode = await proc.exited;

    if (exitCode !== 0) {
      console.error("[decomposer] claude CLI failed:", stderr);
      return fallback(prompt);
    }

    return parseClaudeResponse(stdout);
  } catch (err) {
    console.error("[decomposer] Failed to run claude CLI:", err);
    return fallback(prompt);
  }
}

/**
 * Extract the JSON array from Claude's response.
 * Claude sometimes wraps JSON in markdown fences — we strip those.
 */
function parseClaudeResponse(raw: string): DecomposedTask[] {
  let text = raw.trim();

  // Strip markdown code fences if present
  const fenceMatch = text.match(/```(?:json)?\s*\n?([\s\S]*?)\n?```/);
  if (fenceMatch) {
    text = fenceMatch[1].trim();
  }

  // Try to find the JSON array boundaries
  const start = text.indexOf("[");
  const end = text.lastIndexOf("]");
  if (start !== -1 && end !== -1 && end > start) {
    text = text.slice(start, end + 1);
  }

  const parsed = JSON.parse(text) as Array<{
    name: string;
    dependsOn?: string[];
    mode?: string;
    context?: Record<string, unknown>;
    templateName?: string;
  }>;

  if (!Array.isArray(parsed) || parsed.length === 0) {
    throw new Error("Claude returned an empty or non-array response");
  }

  return parsed.map((t) => ({
    name: t.name,
    dependsOn: t.dependsOn ?? [],
    mode: t.mode === "GUIDED" ? "GUIDED" : "ONE_SHOT",
    context: t.context ?? {},
    templateName: t.templateName ?? "backend-kotlin",
  }));
}

/**
 * Fallback: if Claude CLI is unavailable or returns garbage, create a single
 * task containing the full ticket as context.
 */
function fallback(prompt: string): DecomposedTask[] {
  console.warn("[decomposer] Using fallback — single task created");
  return [
    {
      name: "Implement ticket (auto-fallback)",
      dependsOn: [],
      mode: "GUIDED",
      context: { originalPrompt: prompt },
      templateName: "backend-kotlin",
    },
  ];
}
