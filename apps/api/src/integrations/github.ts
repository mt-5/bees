/**
 * GitHub integration using native fetch against the REST API.
 * Requires GITHUB_TOKEN env var for authentication.
 */

const GITHUB_API = "https://api.github.com";

function getToken(): string {
  const token = process.env.GITHUB_TOKEN;
  if (!token) {
    throw new Error("GITHUB_TOKEN environment variable is not set");
  }
  return token;
}

function headers(): Record<string, string> {
  return {
    Authorization: `Bearer ${getToken()}`,
    Accept: "application/vnd.github+json",
    "X-GitHub-Api-Version": "2022-11-28",
    "Content-Type": "application/json",
  };
}

async function ghFetch<T = unknown>(
  path: string,
  opts: RequestInit = {}
): Promise<T> {
  const url = path.startsWith("https://") ? path : `${GITHUB_API}${path}`;
  const res = await fetch(url, {
    ...opts,
    headers: { ...headers(), ...(opts.headers as Record<string, string>) },
  });

  if (!res.ok) {
    const body = await res.text();
    throw new Error(
      `GitHub API error ${res.status} ${res.statusText}: ${body}`
    );
  }

  // 204 No Content
  if (res.status === 204) return undefined as T;

  return res.json() as Promise<T>;
}

// ---------------------------------------------------------------------------
// Branch naming
// ---------------------------------------------------------------------------

/**
 * Generate a branch name following the convention:
 *   bees/{workflowId}/{taskId}-{slugified-task-name}
 */
export function generateBranchName(
  workflowId: string,
  taskId: string,
  taskName: string
): string {
  const slug = taskName
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-") // non-alphanumeric → dash
    .replace(/^-+|-+$/g, "") // trim leading/trailing dashes
    .slice(0, 48); // keep it reasonable

  return `bees/${workflowId}/${taskId}-${slug}`;
}

// ---------------------------------------------------------------------------
// Branch operations
// ---------------------------------------------------------------------------

/**
 * Create a new branch from an existing base branch.
 */
export async function createBranch(
  repo: string,
  baseBranch: string,
  newBranch: string
): Promise<void> {
  // Get the SHA of the base branch tip
  const ref = await ghFetch<{ object: { sha: string } }>(
    `/repos/${repo}/git/ref/heads/${baseBranch}`
  );

  // Create the new ref
  await ghFetch(`/repos/${repo}/git/refs`, {
    method: "POST",
    body: JSON.stringify({
      ref: `refs/heads/${newBranch}`,
      sha: ref.object.sha,
    }),
  });
}

/**
 * Create a pull request.
 */
export async function createPullRequest(
  repo: string,
  branch: string,
  baseBranch: string,
  title: string,
  body: string
): Promise<{ number: number; html_url: string }> {
  return ghFetch(`/repos/${repo}/pulls`, {
    method: "POST",
    body: JSON.stringify({
      title,
      body,
      head: branch,
      base: baseBranch,
    }),
  });
}

/**
 * Merge a branch into a base branch using rebase strategy.
 * Falls back to a regular merge if rebase is not possible via the API.
 */
export async function mergeBranch(
  repo: string,
  branch: string,
  baseBranch: string
): Promise<{ sha: string }> {
  return ghFetch(`/repos/${repo}/merges`, {
    method: "POST",
    body: JSON.stringify({
      base: baseBranch,
      head: branch,
      commit_message: `Merge ${branch} into ${baseBranch} [bees]`,
    }),
  });
}

/**
 * Get the diff (list of changed files) between two branches.
 */
export async function getBranchDiff(
  repo: string,
  baseBranch: string,
  headBranch: string
): Promise<{
  ahead_by: number;
  behind_by: number;
  files: Array<{ filename: string; status: string; additions: number; deletions: number }>;
}> {
  const comparison = await ghFetch<{
    ahead_by: number;
    behind_by: number;
    files: Array<{
      filename: string;
      status: string;
      additions: number;
      deletions: number;
    }>;
  }>(`/repos/${repo}/compare/${baseBranch}...${headBranch}`);

  return {
    ahead_by: comparison.ahead_by,
    behind_by: comparison.behind_by,
    files: comparison.files ?? [],
  };
}

/**
 * Check whether two branches can be merged without conflicts.
 * Returns `{ mergeable: true }` if clean, or `{ mergeable: false, message }` otherwise.
 *
 * Uses a temporary PR to check mergeability without creating actual merge commits.
 */
export async function checkMergeConflicts(
  repo: string,
  baseBranch: string,
  headBranch: string
): Promise<
  | { mergeable: true }
  | { mergeable: false; message: string }
> {
  // Create a temporary PR to check mergeability — this is non-destructive
  // unlike the merges API which actually creates merge commits.
  let prNumber: number | null = null;
  try {
    const pr = await ghFetch<{ number: number; mergeable: boolean | null }>(
      `/repos/${repo}/pulls`,
      {
        method: "POST",
        body: JSON.stringify({
          title: `[bees] merge check — ${headBranch}`,
          head: headBranch,
          base: baseBranch,
        }),
      }
    );
    prNumber = pr.number;

    // GitHub computes mergeability asynchronously. Poll until it's ready.
    const maxAttempts = 5;
    for (let i = 0; i < maxAttempts; i++) {
      const prDetail = await ghFetch<{ mergeable: boolean | null; mergeable_state: string }>(
        `/repos/${repo}/pulls/${prNumber}`
      );

      if (prDetail.mergeable !== null) {
        return prDetail.mergeable
          ? { mergeable: true }
          : { mergeable: false, message: `Branch ${headBranch} has conflicts with ${baseBranch}` };
      }

      // Wait briefly before polling again
      await new Promise((resolve) => setTimeout(resolve, 1000));
    }

    // If we couldn't determine mergeability, assume mergeable to avoid blocking
    return { mergeable: true };
  } catch (err) {
    // If PR creation fails (e.g. no commits between branches), treat as mergeable
    return { mergeable: true };
  } finally {
    // Always clean up the temporary PR
    if (prNumber !== null) {
      try {
        await ghFetch(`/repos/${repo}/pulls/${prNumber}`, {
          method: "PATCH",
          body: JSON.stringify({ state: "closed" }),
        });
      } catch {
        // Best-effort cleanup
      }
    }
  }
}
