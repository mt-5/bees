FROM node:20-bookworm

# Install system dependencies
RUN apt-get update && apt-get install -y \
    git \
    curl \
    chromium \
    && rm -rf /var/lib/apt/lists/*

# Install Bun
RUN curl -fsSL https://bun.sh/install | bash
ENV PATH="/root/.bun/bin:$PATH"

# Install Claude Code CLI
RUN npm install -g @anthropic-ai/claude-code

# Set up working directory
WORKDIR /workspace

# Copy callback client
COPY callback-client.ts /bees/callback-client.ts
COPY entrypoint.sh /bees/entrypoint.sh
COPY claude-config/ /bees/claude-config/

RUN chmod +x /bees/entrypoint.sh

# Environment variables (injected at runtime)
ENV BEES_CALLBACK_URL=""
ENV BEES_TASK_ID=""
ENV BEES_AGENT_ID=""
ENV BEES_GIT_REPO=""
ENV BEES_GIT_BRANCH=""
ENV BEES_TASK_MODE="one_shot"
ENV BEES_TASK_CONTEXT="{}"
ENV CHROMIUM_PATH="/usr/bin/chromium"

ENTRYPOINT ["/bees/entrypoint.sh"]
