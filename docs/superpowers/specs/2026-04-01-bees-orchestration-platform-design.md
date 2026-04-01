# Bees — Personal AI Orchestration Platform

## Context

Bees is a general-purpose AI workflow tool for parallelizing development work. The core use case: feed in a Jira ticket (or manual task), an AI orchestrator decomposes it into subtasks, assigns each to a specialized agent (bee) running in an isolated Docker container, and the user (beekeeper) reviews and approves at configurable gates before work proceeds. The visual metaphor is a factory floor with animated lime dots (bees, `#CBFB00`) moving between stations.

This is a personal productivity tool, not an enterprise platform. It should be fast to iterate on, simple to run locally, and future-proofed to scale from 2-4 agents up to 10+.

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Frontend | Vue 3 + Vite 8 + TypeScript + shadcn-vue + Tailwind CSS |
| Graph/diagram | Vue Flow (@vue-flow/core) for factory view, DAG editor |
| Data fetching | TanStack Query (REST) + @vueuse/useWebSocket (real-time) |
| Design system | Vercel-style dark mode, primary color #CBFB00 (acid lime) |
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

4. **pgBoss Job Queue** (in-process within API server) — Durable job scheduling backed by PostgreSQL. Handles agent spawn/monitor/cleanup jobs, Slack notification delivery, timeout handling.

5. **Agent Sandboxes** (Docker containers) — Each bee gets its own container with: Claude Code, full repo clone, own git branch, internet + browser access, relevant MCP tools. Reports status back to the API server via HTTP callbacks. Session data persisted to mounted volumes for resumability.

6. **PostgreSQL** — Single database for all persistent state: workflow/task/agent/gate records, event log, pgBoss job queue.

### Data Flow

1. **Task Submission:** User provides Jira ticket URL or manual description → orchestrator AI decomposes into subtasks with dependency DAG → workflow created with tasks.
2. **Agent Execution:** Scheduler resolves DAG, queues tasks with met dependencies → pgBoss spawns Docker containers → each bee runs Claude Code with task-specific context → streams logs/status via HTTP callbacks to API server → API server broadcasts via WebSocket to dashboard.
3. **Gate Hit:** Agent reaches a configured checkpoint → task paused → gate record created with payload (diff, test results, summary) → PG NOTIFY → WebSocket push to dashboard + Slack notification → user reviews and approves/rejects → agent resumes or receives feedback.
4. **Completion:** All subtasks done → final gate (merge review) → user approves → branches merged → containers cleaned up → workflow archived.

### Real-Time Pipeline

```
Agent container → HTTP callback → API server → Postgres event log
                                                      ↓
                                               PG LISTEN/NOTIFY
                                                      ↓
                                            WebSocket hub → Dashboard
```

Dashboard connects via `@vueuse/useWebSocket`. WebSocket events invalidate TanStack Query caches (`queryClient.invalidateQueries()`) to keep REST data in sync.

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
- **MCP config:** which tools are available (Figma, Jira, GitHub, Slack) based on the agent template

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
│   │   │   │   └── useWorkflow.ts      # TanStack Query hooks
│   │   │   ├── stores/             # Pinia stores (if needed)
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
│       │   │   └── slack.ts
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
- Notification badge on the dashboard + Slack message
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
| Slack | Gate notifications, status alerts | `apps/api/src/integrations/slack.ts` |
| Figma (MCP) | Design context for frontend agents | Injected as MCP tool into agent containers |
| Claude Code | AI agent runtime inside each container | Pre-installed in base Docker image |

## Verification Plan

1. **Unit tests** (Vitest): workflow engine state machine transitions, DAG scheduler, event processing
2. **Integration tests**: API routes with test PostgreSQL, pgBoss job execution, WebSocket message flow
3. **Container tests**: agent base image builds, callback client reports status, session persistence survives container restart
4. **E2E smoke test**: create workflow → decompose → spawn 2 agents → hit gate → approve → complete → verify event log
