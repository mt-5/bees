# Bees — Personal AI Orchestration Platform

## Context

Bees is a general-purpose AI workflow tool for parallelizing development work. The core use case: feed in a Jira ticket (or manual task), an AI orchestrator decomposes it into subtasks, assigns each to a specialized agent (bee) running in an isolated Docker container, and the user (beekeeper) reviews and approves at configurable gates before work proceeds. The visual metaphor is a factory floor with animated lime dots (bees, `#CBFB00`) moving between stations.

This is a personal productivity tool, not an enterprise platform. It should be fast to iterate on, simple to run locally, and future-proofed to scale from 2-4 agents up to 10+.

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Frontend | Vue 3 + Vite 8 + TypeScript + shadcn-vue + Tailwind CSS |
| Graph/diagram | Vue Flow (@vue-flow/core) for factory view, DAG editor |
| Data fetching | @vueuse/useWebSocket (real-time) |
| Design system | Vercel-style dark mode, primary color #CBFB00 (acid lime), factory/architect style, reusable component system |
| Backend | Bun + Hono + TypeScript |
| ORM | Prisma |
| Database | PostgreSQL 16 |
| Job queue | pgBoss (Postgres-native, no Redis) |
| Workflow engine | Custom event-sourced state machine (in-process) |
| Containers | Docker (agent sandboxes) |
| Monorepo | Bun workspaces |

## System Architecture

### Components

1. **Dashboard** (`apps/dashboard`) — Vue 3 SPA with factory view (animated bees), agent cards (status/logs/diffs), gate approval panel, and workflow editor (YAML templates + visual config).

2. **API Server** (`apps/api`) — Bun + Hono. Serves REST API, WebSocket hub, workflow engine, Docker container manager. Single process.

3. **Workflow Engine** (in-process within API server) — Event-sourced state machine. Appends events to PostgreSQL event log, updates materialized tables (Workflow, Task, Agent, Gate), fires PG NOTIFY. On server restart, replays events from log to rebuild state.

4. **pgBoss Job Queue** (in-process within API server) — Durable job scheduling backed by PostgreSQL. Handles agent spawn/monitor/cleanup jobs, notification delivery, timeout handling.

5. **Agent Sandboxes** (Docker containers) — Each bee gets its own container with: Claude Code, full repo clone, own git branch, internet + browser access, relevant MCP tools. Reports status back to the API server via HTTP callbacks. Session data persisted to mounted volumes for resumability.

6. **PostgreSQL** — Single database for all persistent state: workflow/task/agent/gate records, event log, pgBoss job queue.

### Data Flow

1. **Task Submission:** User provides Jira ticket URL or manual description → orchestrator AI decomposes into subtasks with dependency DAG → workflow created with tasks.
2. **Agent Execution:** Scheduler resolves DAG, queues tasks with met dependencies → pgBoss spawns Docker containers → each bee runs Claude Code with task-specific context → streams logs/status via HTTP callbacks to API server → API server broadcasts via WebSocket to dashboard.
3. **Gate Hit:** Agent reaches a configured checkpoint → task paused → gate record created with payload (diff, test results, summary) → PG NOTIFY → WebSocket push to dashboard → user reviews and approves/rejects → agent resumes or receives feedback.
4. **Completion:** All subtasks done → final gate (merge review) → user approves → branches merged → containers cleaned up → workflow archived.

### Real-Time Pipeline

```
Agent container → HTTP callback → API server → Postgres event log
                                                      ↓
                                               PG LISTEN/NOTIFY
                                                      ↓
                                            WebSocket hub → Dashboard
```

Dashboard connects via `@vueuse/useWebSocket`. WebSocket events update Pinia stores directly, keeping all components reactive in real-time. REST calls (create workflow, approve gate, CRUD templates) use plain `fetch` or Hono RPC client.

## Data Model

### Workflow

| Field | Type | Description |
|-------|------|-------------|
| id | UUID | PK |
| name | String | e.g., "JIRA-1234: Add payment retry" |
| status | Enum | pending, running, paused_at_gate, completed, failed |
| sourceType | String | "jira", "manual", "yaml" |
| sourceRef | String? | Jira ticket URL or YAML path |
| config | JSON | Merged YAML template + AI decomposition result |
| createdAt | DateTime | |
| updatedAt | DateTime | |

### Task

| Field | Type | Description |
|-------|------|-------------|
| id | UUID | PK |
| workflowId | UUID | FK → Workflow |
| name | String | e.g., "Implement payment retry endpoint" |
| status | Enum | pending, queued, running, waiting_gate, completed, failed |
| agentId | UUID? | FK → Agent (assigned when started) |
| dependsOn | UUID[] | Task IDs that must complete first (DAG edges) |
| context | JSON | Repo, branch, files, instructions, MCP tools |
| order | Int | Position in factory pipeline view |
| createdAt | DateTime | |

### Agent

| Field | Type | Description |
|-------|------|-------------|
| id | UUID | PK |
| containerId | String | Docker container ID |
| templateId | UUID? | FK → AgentTemplate |
| status | Enum | starting, running, idle, stopped, crashed |
| resources | JSON | CPU/mem limits, timeout |
| gitBranch | String | e.g., "bees/wf-123/task-456-backend" |
| sessionId | String? | Claude Code session ID (for resume) |
| sessionVolume | String | Path to persistent volume for session data |
| createdAt | DateTime | |
| stoppedAt | DateTime? | |

### Gate

| Field | Type | Description |
|-------|------|-------------|
| id | UUID | PK |
| taskId | UUID | FK → Task |
| type | String | "code_review", "test_pass", "merge_approval", or custom |
| status | Enum | pending, waiting, approved, rejected |
| payload | JSON | Diff, test results, agent's summary |
| resolution | JSON? | User feedback, requested changes |
| resolvedAt | DateTime? | |

### Event (append-only log — source of truth)

| Field | Type | Description |
|-------|------|-------------|
| id | UUID | PK |
| workflowId | UUID | FK → Workflow |
| type | String | Event type (see below) |
| payload | JSON | Event-specific data |
| sequence | Int | Monotonic counter per workflow |
| createdAt | DateTime | |

### AgentTemplate (reusable bee configs)

| Field | Type | Description |
|-------|------|-------------|
| id | UUID | PK |
| name | String | e.g., "Backend Kotlin Agent", "Vue Frontend Agent" |
| description | String | |
| baseImage | String | e.g., "bees-agent:latest" |
| mcpTools | String[] | e.g., ["github", "jira", "figma"] |
| systemPrompt | String | CLAUDE.md content for this agent type |
| defaultGates | JSON | Gates auto-attached to tasks using this template |
| resources | JSON | Default CPU/mem/timeout |

### Event Types

| Event | Description |
|-------|-------------|
| workflow.created | New workflow from Jira/manual/YAML |
| workflow.decomposed | AI split ticket into tasks + DAG |
| task.queued | Dependencies met, ready to run |
| task.started | Agent container spawned |
| task.progress | Agent log/status update |
| gate.waiting | Agent hit checkpoint, paused |
| gate.approved | User approved, agent resumes |
| gate.rejected | User rejected, agent gets feedback |
| task.completed | Agent finished successfully |
| task.failed | Agent crashed or timed out |
| workflow.completed | All tasks done, final gate passed |
| agent.log | Streaming stdout/stderr from bee |

## Workflow Engine

The engine is an in-process event-sourced state machine:

1. **On every event:** append to Event table (immutable) → state machine processes event → updates materialized Workflow/Task/Agent/Gate tables → PG NOTIFY on `bees_events` channel → WebSocket broadcast to dashboard.

2. **On server restart:** replay all events from Event table to rebuild in-memory state. Materialized tables are a cache; the event log is truth.

3. **DAG Scheduler:** when a task completes, the scheduler checks all tasks whose `dependsOn` are now fully satisfied and queues them. Multiple tasks can be queued simultaneously for parallel execution.

4. **Gate handling:** when an agent reports a gate checkpoint, the engine pauses the task, creates a Gate record, and sends notifications. On user approval, the engine emits `gate.approved` and the agent is signaled to continue. On rejection, `gate.rejected` is emitted with the user's feedback.

## Agent Modes

Each task is assigned one of two execution modes:

### One-Shot Mode

Context in → PR out. The agent receives full context (task description, files, instructions, repo) and works autonomously until it produces a result. No interaction with the user during execution. The only pause point is the gate at the end (code review before merge).

- Best for: well-defined tasks with clear acceptance criteria, test writing, mechanical refactors
- Flow: `task.started` → agent works → `gate.waiting` (final review) → `gate.approved` → `task.completed`
- The agent's system prompt instructs it to make all decisions independently and not request user input

### Guided Mode

The agent may pause mid-task to ask follow-up questions — clarifications, design decisions, ambiguous requirements. Questions surface on the dashboard. The agent blocks until the user responds, then continues.

- Best for: complex features, UI work requiring design judgment, tasks with ambiguous scope
- Flow: `task.started` → agent works → `agent.question` (user input needed) → user responds → agent continues → ... → `gate.waiting` → `task.completed`
- Questions are different from gates: gates are formal checkpoints with diffs/artifacts, questions are conversational mid-task clarifications

### New Event Type

| Event | Description |
|-------|-------------|
| agent.question | Agent asking the user a follow-up question (guided mode only) |
| agent.answer | User's response to an agent question |

### Data Model Addition

The Task model gets a `mode` field:

| Field | Type | Description |
|-------|------|-------------|
| mode | Enum | `one_shot` or `guided` |

The AgentTemplate's `defaultGates` config also specifies the default mode for tasks using that template. Can be overridden per-task.

Agent questions are stored as a lightweight exchange on the Task:

| Field | Type | Description |
|-------|------|-------------|
| id | UUID | PK |
| taskId | UUID | FK → Task |
| question | String | Agent's question text |
| answer | String? | User's response (null while waiting) |
| createdAt | DateTime | |
| answeredAt | DateTime? | |

## Agent Sandbox Design

### Base Image

A single Docker image (`bees-agent`) pre-built with:
- Claude Code CLI
- Node.js, Bun, Git, browser (Chromium headless)
- Language-specific tooling as needed (Kotlin/JDK, Python, etc. — can be layered)
- MCP tool connectors
- Callback client (lightweight HTTP client that reports status to the orchestrator)

The base image is built once and cached. It changes rarely.

### Runtime Injection

Everything task-specific is injected at container start, not baked into the image:
- **Environment variables:** orchestrator callback URL, task ID, agent ID, git repo URL, branch name
- **Volume mounts:** session persistence volume, shared artifacts volume, CLAUDE.md / agent instructions
- **MCP config:** which tools are available (Figma, Jira, GitHub) based on the agent template

### Session Resumability

- Each container mounts a persistent volume at `/bees/sessions/{agent-id}/`
- Claude Code's session directory is configured to write to this volume
- The Agent record stores `sessionId` (Claude Code session ID) alongside `containerId`
- To resume after a crash: spin up new container with the same volume mount → Claude Code picks up existing session
- The Event table also stores key agent outputs as a safety net

### Agent ↔ Orchestrator Protocol

Agents communicate with the orchestrator via HTTP callbacks:
- `POST /api/callbacks/status` — status change (running, idle, waiting_gate, completed, failed)
- `POST /api/callbacks/log` — log line / progress update
- `POST /api/callbacks/gate` — agent requesting a gate checkpoint (includes payload: diff, summary, etc.)

The orchestrator also monitors containers via Docker API for crash/health detection.

## Secrets Management

Agent containers need tokens for integrations. Secrets must never be baked into Docker images.

**Strategy:** All secrets live in a root `.env` file (gitignored). The Docker manager injects only the secrets an agent needs (based on its template's `mcpTools` list) as environment variables at container start via Docker's `--env` / `--env-file` flags. The `.env.example` file documents required keys without values.

**Claude Code authentication:** Agents use the Claude Code subscription (Max plan), not Anthropic API keys. The host's Claude Code auth session (`~/.claude/`) is mounted read-only into each agent container. This means all agents share the subscription's concurrent session limits — the orchestrator must respect these limits when spawning agents.

Secrets needed:

- `GITHUB_TOKEN` — GitHub operations (branch, PR, merge)
- `JIRA_API_TOKEN` + `JIRA_EMAIL` + `JIRA_BASE_URL` — Jira integration
- `FIGMA_ACCESS_TOKEN` — Figma MCP (frontend agents only)

Note: No `ANTHROPIC_API_KEY` needed — Claude Code subscription handles authentication.

## Runaway Protection & Limits

Agents running in Docker containers with internet access need safety limits, even on a subscription model.

### Subscription-Aware Scheduling

- The Claude Code Max plan has concurrent session limits. The orchestrator tracks active Claude Code sessions and queues excess agents rather than spawning them all at once.
- `maxConcurrentAgents` config setting (default: 5) — enforced by the scheduler.

### Kill Switch

- **Per-agent kill** — dashboard button to immediately stop any agent (sends SIGTERM to container, marks task as failed)
- **Per-workflow pause/resume** — pauses all running tasks in a workflow
- **Per-workflow cancel** — stops all agents, cleans up containers, leaves branches for manual inspection

### Timeout Policies

- **Max execution time per task** — configurable on AgentTemplate, default 30 minutes. The orchestrator sets a pgBoss delayed job that fires at the deadline. If the task is still running, the agent is paused and a gate is created: "Task exceeded time limit. Continue or kill?"
- **Idle timeout** — if no callback is received from an agent for 5 minutes, the orchestrator checks container health via Docker API. If the container is alive but silent, it triggers a status check. If the container is dead, the task is marked as failed with crash recovery available.
- **Max retries** — when a gate is rejected, the agent can retry up to N times (default: 2) before the task is escalated to manual intervention.

## Git Conflict Strategy

Multiple agents working on the same repo in parallel will create branches that may conflict when merged.

### Branch Naming Convention

Each agent works on its own branch: `bees/{workflow-id}/{task-id}-{short-name}` (e.g., `bees/wf-123/task-456-backend-api`). All branches fork from the same base (usually `main` or a feature branch specified in the workflow config).

### Merge Strategy

1. **During parallel work:** agents are fully isolated on separate branches. No conflicts possible.
2. **At completion:** tasks merge in dependency order. The first task to complete merges cleanly. Subsequent tasks rebase onto the updated base before merging.
3. **On conflict:** if rebase fails, the orchestrator creates a special `merge_conflict` gate with the conflict details (files, diff). The user can:
   - Resolve manually and approve
   - Ask the agent to retry the rebase (in guided mode, with context about what the other agent changed)
   - Cancel the conflicting task
4. **Prevention:** when defining tasks, the orchestrator AI should try to minimize file overlap between parallel tasks. The decomposition prompt explicitly instructs this.

## Development Experience

### Dev Mode (working ON Bees)

- **Dashboard:** `bun run dev` in `apps/dashboard` — Vite 8 HMR (instant reloads)
- **API Server:** `bun --hot src/index.ts` in `apps/api` — Bun hot reload (sub-second)
- **PostgreSQL:** single container via `docker compose -f docker/docker-compose.dev.yml up`
- **Agent containers:** use pre-built base image, `docker run` with volume mounts, 2-3 second spin-up

### Production Mode

All services in Docker Compose:
- `bees-db` — PostgreSQL 16 (persistent volume)
- `bees-api` — Bun + Hono server
- `bees-dashboard` — static Vite build served by Bun/nginx
- `bee-{id}` — dynamic agent containers (created/destroyed per task)

## Project Structure

```
bees/
├── apps/
│   ├── dashboard/                  # Vue 3 + Vite 8 + shadcn-vue
│   │   ├── src/
│   │   │   ├── components/
│   │   │   │   ├── factory/        # Factory view (animated bees)
│   │   │   │   ├── agents/         # Agent cards, status, logs
│   │   │   │   ├── gates/          # Gate approval UI
│   │   │   │   ├── workflows/      # Workflow list, editor
│   │   │   │   └── ui/             # shadcn-vue components
│   │   │   ├── composables/
│   │   │   │   ├── useBeesSocket.ts    # @vueuse/useWebSocket wrapper
│   │   │   │   └── useApi.ts           # REST helpers (fetch / Hono RPC)
│   │   │   ├── stores/             # Pinia stores (real-time state)
│   │   │   ├── types/
│   │   │   ├── lib/
│   │   │   ├── router/
│   │   │   ├── App.vue
│   │   │   └── main.ts
│   │   ├── index.html
│   │   ├── vite.config.ts
│   │   ├── tailwind.config.ts
│   │   ├── tsconfig.json
│   │   └── package.json
│   │
│   └── api/                        # Bun + Hono server
│       ├── src/
│       │   ├── routes/
│       │   │   ├── workflows.ts
│       │   │   ├── tasks.ts
│       │   │   ├── agents.ts
│       │   │   ├── gates.ts
│       │   │   ├── templates.ts
│       │   │   └── callbacks.ts    # Agent → orchestrator callbacks
│       │   ├── engine/
│       │   │   ├── state-machine.ts
│       │   │   ├── events.ts
│       │   │   ├── scheduler.ts
│       │   │   └── notifier.ts
│       │   ├── docker/
│       │   │   ├── manager.ts      # Container lifecycle (dockerode)
│       │   │   ├── health.ts
│       │   │   └── volumes.ts
│       │   ├── integrations/
│       │   │   ├── jira.ts
│       │   │   ├── github.ts
│       │   │   └── slack.ts           # Post-MVP (BeeBot)
│       │   ├── ws/
│       │   │   └── hub.ts          # WebSocket + PG LISTEN
│       │   ├── db/
│       │   │   └── client.ts
│       │   ├── jobs/
│       │   │   └── queue.ts        # pgBoss setup
│       │   └── index.ts
│       ├── tsconfig.json
│       └── package.json
│
├── packages/
│   └── shared/                     # Shared types FE ↔ BE
│       ├── src/
│       │   ├── events.ts
│       │   ├── models.ts
│       │   ├── ws-messages.ts
│       │   └── index.ts
│       ├── tsconfig.json
│       └── package.json
│
├── agent/                          # Agent container definition
│   ├── Dockerfile
│   ├── entrypoint.sh
│   ├── callback-client.ts
│   └── claude-config/
│       └── settings.json
│
├── prisma/
│   ├── schema.prisma
│   └── migrations/
│
├── templates/                      # YAML workflow + agent templates
│   ├── agents/
│   │   ├── backend-kotlin.yaml
│   │   ├── frontend-vue.yaml
│   │   └── e2e-cypress.yaml
│   └── workflows/
│       └── jira-decompose.yaml
│
├── docker/
│   ├── docker-compose.yml          # Production
│   ├── docker-compose.dev.yml      # Dev: just Postgres
│   └── Dockerfile.api
│
├── package.json                    # Root workspace
├── bun.lockb
├── .env.example
├── .gitignore
├── README.md
└── LICENSE
```

## Dashboard UI

### Visual Style

Vercel-inspired dark mode with `#CBFB00` (acid lime) as the primary accent color:

- Background: near-black (`#0a0a0a`), card surfaces (`#141414`)
- Primary accent: `#CBFB00` — used for active states, bee dots, progress indicators, CTAs
- Text: white/gray hierarchy (`#fafafa`, `#a1a1aa`, `#71717a`)
- Borders: subtle (`#27272a`)
- Status colors: success green, error red, warning amber — primary lime for active/in-progress
- Typography: Inter or Geist Sans, monospace for logs/code

### Factory View (main dashboard)

Built with **Vue Flow** (`@vue-flow/core`). A visual factory/assembly-line diagram where:

- **Stations** are custom Vue Flow nodes representing workflow stages (decomposition → parallel work → gates → merge)
- **Lime dots (bees)** (`#CBFB00`) animate along Vue Flow edges showing real-time agent activity
- Clicking a bee opens its detail card (logs, current file, progress)
- Gates appear as checkpoint nodes between stations — red when blocking, lime when approved
- Vue Flow provides zoom, pan, minimap out of the box
- DAG layout computed automatically from task dependencies

### Agent Cards

Each bee has a detail card showing:
- Current status (running/waiting/idle/crashed) with color coding
- Live log stream
- Current git diff / files changed
- Task description and context
- Gate status (if at a checkpoint)

### Gate Approval Panel

When a bee hits a gate:
- Notification badge on the dashboard
- Gate panel shows: agent's summary, diff, test results
- Actions: Approve (agent continues), Reject with feedback (agent retries), Cancel task

### Workflow Editor

- List of active/completed workflows
- Start new workflow: paste Jira URL or describe manually
- Visual DAG editor for task dependencies
- YAML template selector for agent configurations

## Integrations

| Integration | Purpose | Implementation |
|-------------|---------|----------------|
| Jira (Atlassian MCP) | Fetch ticket details for AI decomposition | `apps/api/src/integrations/jira.ts` |
| GitHub | Branch creation, PR management, merge | `apps/api/src/integrations/github.ts` |
| Figma (MCP) | Design context for frontend agents | Injected as MCP tool into agent containers |
| Claude Code | AI agent runtime inside each container | Pre-installed in base Docker image |
| Slack (post-MVP) | BeeBot — gate notifications, status alerts | `apps/api/src/integrations/slack.ts` |

## Verification Plan

1. **Unit tests** (Vitest): workflow engine state machine transitions, DAG scheduler, event processing
2. **Integration tests**: API routes with test PostgreSQL, pgBoss job execution, WebSocket message flow
3. **Container tests**: agent base image builds, callback client reports status, session persistence survives container restart
4. **E2E smoke test**: create workflow → decompose → spawn 2 agents → hit gate → approve → complete → verify event log
