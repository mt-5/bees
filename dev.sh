#!/usr/bin/env bash
set -e

export PATH="$HOME/.bun/bin:$PATH"

# Colors
LIME='\033[38;2;203;251;0m'
DIM='\033[2m'
BOLD='\033[1m'
RESET='\033[0m'

echo -e "${LIME}${BOLD}🐝 Bees — AI Orchestration${RESET}"
echo ""

# Check prerequisites
command -v bun >/dev/null 2>&1 || { echo "❌ Bun not found. Install: curl -fsSL https://bun.sh/install | bash"; exit 1; }
command -v docker >/dev/null 2>&1 || { echo "❌ Docker not found. Install Docker Desktop first."; exit 1; }

# Ensure .env exists
if [ ! -f .env ]; then
  echo -e "${DIM}Creating .env from .env.example...${RESET}"
  cp .env.example .env
fi

# Install dependencies
echo -e "${DIM}Installing dependencies...${RESET}"
bun install --silent

# Start Postgres
echo -e "${DIM}Starting PostgreSQL...${RESET}"
docker compose -f docker/docker-compose.dev.yml up -d --wait 2>/dev/null

# Run migrations
echo -e "${DIM}Running database migrations...${RESET}"
bunx prisma migrate dev --skip-generate 2>/dev/null || bunx prisma db push 2>/dev/null
bunx prisma generate 2>/dev/null

echo ""
echo -e "${LIME}${BOLD}Starting services...${RESET}"
echo -e "  ${LIME}→${RESET} API:       http://localhost:3001"
echo -e "  ${LIME}→${RESET} Dashboard: http://localhost:5173"
echo ""

# Trap to kill background processes on exit
cleanup() {
  echo ""
  echo -e "${DIM}Shutting down...${RESET}"
  kill $API_PID $DASHBOARD_PID 2>/dev/null
  wait $API_PID $DASHBOARD_PID 2>/dev/null
  echo -e "${LIME}🐝 Bees stopped.${RESET}"
}
trap cleanup EXIT INT TERM

# Start API server
cd apps/api
bun --hot src/index.ts &
API_PID=$!
cd ../..

# Start dashboard
cd apps/dashboard
bunx vite --port 5173 &
DASHBOARD_PID=$!
cd ../..

# Wait for either to exit
wait
