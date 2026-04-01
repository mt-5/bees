/**
 * Jira integration — fetch ticket details via REST API.
 *
 * Required env vars:
 *   JIRA_API_TOKEN  — Jira API token (not password)
 *   JIRA_EMAIL      — email of the Jira account that owns the token
 *   JIRA_BASE_URL   — e.g. https://company.atlassian.net
 */

export interface JiraTicket {
  key: string;
  summary: string;
  description: string;
  acceptanceCriteria: string;
  subtasks: Array<{ key: string; summary: string }>;
  labels: string[];
  priority: string;
}

/**
 * Parse a Jira URL and extract the issue key.
 *
 * Supported formats:
 *   https://company.atlassian.net/browse/PROJ-123
 *   https://company.atlassian.net/jira/software/projects/PROJ/boards/1?selectedIssue=PROJ-123
 */
export function parseJiraUrl(url: string): string {
  // Try ?selectedIssue= query param first
  try {
    const parsed = new URL(url);
    const selectedIssue = parsed.searchParams.get("selectedIssue");
    if (selectedIssue && /^[A-Z][A-Z0-9]+-\d+$/.test(selectedIssue)) {
      return selectedIssue;
    }
  } catch {
    // Not a valid URL — fall through
  }

  // Try /browse/PROJ-123 path
  const browseMatch = url.match(/\/browse\/([A-Z][A-Z0-9]+-\d+)/);
  if (browseMatch) {
    return browseMatch[1];
  }

  // Last resort: try to find any issue-key-shaped token in the string
  const genericMatch = url.match(/\b([A-Z][A-Z0-9]+-\d+)\b/);
  if (genericMatch) {
    return genericMatch[1];
  }

  throw new Error(`Could not extract Jira issue key from URL: ${url}`);
}

/**
 * Fetch a Jira ticket's details via the REST API.
 */
export async function fetchTicket(ticketUrl: string): Promise<JiraTicket> {
  const baseUrl = process.env.JIRA_BASE_URL;
  const email = process.env.JIRA_EMAIL;
  const token = process.env.JIRA_API_TOKEN;

  if (!baseUrl || !email || !token) {
    throw new Error(
      "Missing Jira configuration. Set JIRA_BASE_URL, JIRA_EMAIL, and JIRA_API_TOKEN env vars."
    );
  }

  const issueKey = parseJiraUrl(ticketUrl);
  const auth = Buffer.from(`${email}:${token}`).toString("base64");

  const response = await fetch(
    `${baseUrl.replace(/\/$/, "")}/rest/api/3/issue/${issueKey}`,
    {
      headers: {
        Authorization: `Basic ${auth}`,
        Accept: "application/json",
      },
    }
  );

  if (!response.ok) {
    const text = await response.text();
    throw new Error(
      `Jira API error (${response.status}): ${text}`
    );
  }

  const data = (await response.json()) as {
    key: string;
    fields: {
      summary: string;
      description: unknown;
      // Acceptance criteria is commonly stored in a custom field or in the
      // description itself. We try the standard custom-field name first, then
      // fall back to empty string.
      [key: string]: unknown;
      subtasks?: Array<{ key: string; fields: { summary: string } }>;
      labels?: string[];
      priority?: { name: string };
    };
  };

  // Atlassian Document Format (ADF) descriptions need to be flattened to text
  const description = flattenAdf(data.fields.description);

  // Try common custom field names for acceptance criteria
  const acceptanceCriteria =
    extractAcceptanceCriteria(data.fields) ||
    extractAcceptanceCriteriaFromDescription(description);

  return {
    key: data.key,
    summary: data.fields.summary ?? "",
    description,
    acceptanceCriteria,
    subtasks: (data.fields.subtasks ?? []).map((s) => ({
      key: s.key,
      summary: s.fields.summary,
    })),
    labels: data.fields.labels ?? [],
    priority: data.fields.priority?.name ?? "Medium",
  };
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

/**
 * Recursively flatten an Atlassian Document Format node to plain text.
 */
function flattenAdf(node: unknown): string {
  if (!node || typeof node !== "object") return String(node ?? "");

  const n = node as { type?: string; text?: string; content?: unknown[] };

  if (n.type === "text" && typeof n.text === "string") {
    return n.text;
  }

  if (Array.isArray(n.content)) {
    return n.content.map(flattenAdf).join("\n");
  }

  return "";
}

/**
 * Try to extract acceptance criteria from well-known custom fields.
 */
function extractAcceptanceCriteria(
  fields: Record<string, unknown>
): string {
  // Common custom field labels Jira admins use
  for (const key of Object.keys(fields)) {
    if (
      key.startsWith("customfield_") &&
      typeof fields[key] === "string" &&
      (fields[key] as string).length > 0
    ) {
      // Heuristic: skip very short values — they are unlikely to be AC
      continue;
    }
    // ADF-style custom field
    if (
      key.startsWith("customfield_") &&
      fields[key] &&
      typeof fields[key] === "object"
    ) {
      const text = flattenAdf(fields[key]);
      if (text.length > 30) {
        // Likely acceptance criteria or a long rich-text field
        return text;
      }
    }
  }
  return "";
}

/**
 * Fall back: try to pull an "Acceptance Criteria" section from the description.
 */
function extractAcceptanceCriteriaFromDescription(
  description: string
): string {
  const match = description.match(
    /acceptance\s+criteria[:\s]*\n([\s\S]*?)(?:\n\n|\n(?=[A-Z][a-z])|$)/i
  );
  return match ? match[1].trim() : "";
}
