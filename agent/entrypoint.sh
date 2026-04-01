#!/usr/bin/env bash
set -euo pipefail

# --- Callback helper ---
report() {
  local endpoint="$1"
  local payload="$2"
  curl -sf -X POST \
    -H "Content-Type: application/json" \
    -d "$payload" \
    "${BEES_CALLBACK_URL}/api/callbacks/${endpoint}" \
    || echo "[bees] WARNING: Failed to report to ${endpoint}"
}

report_status() {
  report "status" "{\"agentId\":\"${BEES_AGENT_ID}\",\"taskId\":\"${BEES_TASK_ID}\",\"status\":\"$1\"}"
}

report_log() {
  local level="${2:-info}"
  report "log" "{\"agentId\":\"${BEES_AGENT_ID}\",\"taskId\":\"${BEES_TASK_ID}\",\"message\":\"$1\",\"level\":\"${level}\"}"
}

report_complete() {
  report "complete" "{\"taskId\":\"${BEES_TASK_ID}\"}"
}

report_failed() {
  report_status "failed"
  report_log "$1" "error"
  # Also emit a task.failed event via log
  report "log" "{\"agentId\":\"${BEES_AGENT_ID}\",\"taskId\":\"${BEES_TASK_ID}\",\"message\":\"Agent failed: $1\",\"level\":\"error\"}"
}

# --- Error trap ---
on_error() {
  local exit_code=$?
  report_failed "Entrypoint exited with code ${exit_code}"
  exit "${exit_code}"
}
trap on_error ERR

# --- Step 1: Report starting ---
report_status "starting"
report_log "Agent container starting"

# --- Step 2: Clone the git repo ---
if [ -z "${BEES_GIT_REPO}" ]; then
  report_failed "BEES_GIT_REPO is not set"
  exit 1
fi

if [ -z "${BEES_GIT_BRANCH}" ]; then
  report_failed "BEES_GIT_BRANCH is not set — orchestrator must provide branch name"
  exit 1
fi

# Determine the base branch (defaults to main)
BEES_GIT_BASE_BRANCH="${BEES_GIT_BASE_BRANCH:-main}"

report_log "Cloning repository: ${BEES_GIT_REPO} (base: ${BEES_GIT_BASE_BRANCH})"
git clone --branch "${BEES_GIT_BASE_BRANCH}" "${BEES_GIT_REPO}" /workspace
cd /workspace

# --- Step 3: Create and checkout the task branch ---
# The branch name follows bees/{workflowId}/{taskId}-{slug} convention
# and is fully provided by the orchestrator via BEES_GIT_BRANCH.
report_log "Creating branch: ${BEES_GIT_BRANCH} from ${BEES_GIT_BASE_BRANCH}"
git checkout -b "${BEES_GIT_BRANCH}"

# --- Step 4: Configure git identity ---
git config user.name "Bees Agent"
git config user.email "bees-agent@soenergy.co"

# --- Step 5: Copy CLAUDE.md if mounted ---
if [ -f /bees/claude.md ]; then
  report_log "Applying mounted CLAUDE.md"
  cp /bees/claude.md /workspace/CLAUDE.md
fi

# --- Step 6: Set up Claude Code config ---
mkdir -p /root/.claude
if [ -d /bees/claude-config ] && [ -f /bees/claude-config/settings.json ]; then
  cp /bees/claude-config/settings.json /root/.claude/settings.json
fi

# --- Step 7: Report running ---
report_status "running"
report_log "Agent is running, starting Claude Code"

# --- Step 8: Extract task prompt from context ---
TASK_PROMPT=$(echo "${BEES_TASK_CONTEXT}" | jq -r '.prompt // .description // "Complete the assigned task."')

# --- Step 9: Run Claude Code ---
CLAUDE_EXIT=0
if [ "${BEES_TASK_MODE}" = "one_shot" ]; then
  report_log "Running in one-shot mode"
  claude -p --output-format text "${TASK_PROMPT}" 2>&1 | while IFS= read -r line; do
    # Stream output lines as log entries
    echo "${line}"
  done
  CLAUDE_EXIT=${PIPESTATUS[0]}
else
  report_log "Running in guided mode"
  claude -p --output-format text "${TASK_PROMPT}" 2>&1 | while IFS= read -r line; do
    echo "${line}"
  done
  CLAUDE_EXIT=${PIPESTATUS[0]}
fi

if [ "${CLAUDE_EXIT}" -ne 0 ]; then
  report_failed "Claude Code exited with code ${CLAUDE_EXIT}"
  exit "${CLAUDE_EXIT}"
fi

# --- Step 10: Commit and push changes ---
report_log "Checking for changes to commit"
cd /workspace

if [ -n "$(git status --porcelain)" ]; then
  report_log "Committing changes"
  git add -A
  git commit -m "bees: automated changes by agent ${BEES_AGENT_ID}

Task: ${BEES_TASK_ID}
Co-Authored-By: Bees Agent <bees-agent@soenergy.co>"

  report_log "Pushing branch: ${BEES_GIT_BRANCH}"
  git push origin "${BEES_GIT_BRANCH}" --force-with-lease
else
  report_log "No changes to commit"
fi

# --- Step 11: Report completed ---
report_status "completed"
report_complete
report_log "Agent completed successfully"
