<p align="center">
  <img src="docs/bees-logo.png" alt="Bees Logo" width="200">
</p>

# Bees

AI agent orchestration platform that coordinates multiple Claude Code agents to execute complex, multi-step workflows. Define a high-level objective, and Bees decomposes it into tasks, spawns isolated Docker containers for each agent, manages dependencies and approval gates, and streams progress to a real-time dashboard.

## Quick Start

### Prerequisites

- [Docker](https://docs.docker.com/get-docker/) and Docker Compose
- [Bun](https://bun.sh/) (v1+)

### Development Setup

```bash
# Clone and install
git clone <repo-url> && cd bees
bun install

# Start the dev database
docker compose -f docker/docker-compose.dev.yml up -d

# Run database migrations
bun run db:migrate

# Start API and dashboard in dev mode
bun run dev
```

The API runs on `http://localhost:3001` and the dashboard on `http://localhost:5173`.

### Production Deployment

```bash
# Copy and configure environment
cp .env.example .env
# Edit .env with your API keys (ANTHROPIC_API_KEY, GITHUB_TOKEN, etc.)

# Launch the full stack
docker compose -f docker/docker-compose.yml up -d

# Run migrations against the containerized database
DATABASE_URL="postgresql://bees:bees@localhost:5432/bees?schema=public" bun run db:migrate
```

Dashboard available at `http://localhost:5173`, API at `http://localhost:3001`.

## Architecture

```text
                  +-------------------+
                  |    Dashboard      |  Vue 3 + Vue Flow
                  |   (port 5173)     |  Real-time via WebSocket
                  +---------+---------+
                            |
                  +---------+---------+
                  |     API Server    |  Hono + Bun
                  |   (port 3001)     |  Event-sourced state machine
                  +---------+---------+
                       |         |
             +---------+    +----+------+
             |               |          |
      +------+------+  +----+---+  +---+--------+
      |  PostgreSQL  |  | Docker |  | Integrations|
      |  Event Store |  | Agents |  | Jira/GitHub |
      +-------------+  +--------+  +-------------+
```

**Event-sourced state machine** -- every workflow mutation is an immutable event. Materialized views (Workflow, Task, Agent, Gate) are updated as projections.

**Sandboxed agents** -- each task runs in its own Docker container with resource limits, a session volume, and callback URLs back to the API.

**Approval gates** -- agents can pause at checkpoints (code review, PR approval, manual confirmation) and resume once a human or automated rule resolves the gate.

## Tech Stack

| Layer | Technology |
| ----- | ---------- |
| Runtime | Bun |
| API Framework | Hono |
| Database | PostgreSQL 16 + Prisma (with `@prisma/adapter-pg`) |
| Real-time | WebSocket (native Bun) + PG LISTEN/NOTIFY |
| Agent Isolation | Docker (dockerode) |
| Dashboard | Vue 3, Vue Flow, TailwindCSS |
| Shared Types | `@bees/shared` workspace package |

## Development Commands

| Command | Description |
| ------- | ----------- |
| `bun run dev` | Start all apps in dev mode |
| `bun run dev:api` | Start API server only |
| `bun run dev:dashboard` | Start dashboard only |
| `bun run build` | Build all apps |
| `bun run test` | Run all tests |
| `bun run db:migrate` | Run Prisma migrations |
| `bun run db:push` | Push schema changes (no migration) |
| `bun run db:studio` | Open Prisma Studio |

## API Endpoints

### Workflows

- `POST /api/workflows` -- Create a workflow (with optional Jira decomposition)
- `GET /api/workflows` -- List workflows
- `GET /api/workflows/:id` -- Get workflow detail
- `DELETE /api/workflows/:id` -- Delete workflow
- `POST /api/workflows/:id/pause` -- Pause all running tasks
- `POST /api/workflows/:id/cancel` -- Cancel workflow and cleanup containers

### Tasks and Agents

- `GET /api/tasks/:id` -- Get task detail
- `POST /api/tasks/:id/answer` -- Answer an agent question
- `POST /api/agents/:id/kill` -- Kill a specific agent container

### Gates

- `GET /api/gates/pending` -- List pending gates
- `POST /api/gates/:id/approve` -- Approve a gate
- `POST /api/gates/:id/reject` -- Reject a gate

### Agent Callbacks

- `POST /api/callbacks/status` -- Agent status update
- `POST /api/callbacks/log` -- Agent log entry
- `POST /api/callbacks/gate` -- Agent requests approval gate
- `POST /api/callbacks/question` -- Agent asks a question
- `POST /api/callbacks/complete` -- Agent reports task completion

### WebSocket

- `ws://localhost:3001/ws` -- Real-time event stream (subscribe to workflows)

## License

This project is licensed under the [MIT License](LICENSE).
