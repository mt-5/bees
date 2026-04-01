<script setup lang="ts">
import { ref } from "vue";
import type { Task, Agent, Gate } from "@bees/shared";
import { AgentStatus } from "@bees/shared";
import AgentLogStream from "./AgentLogStream.vue";

const props = defineProps<{
  task: Task;
  agent: Agent | null;
  gates: Gate[];
  workflowId: string;
}>();

const showLogs = ref(false);

function agentStatusColor(status: AgentStatus): string {
  switch (status) {
    case AgentStatus.Running:
      return "text-primary";
    case AgentStatus.Starting:
      return "text-warning";
    case AgentStatus.Idle:
      return "text-text-muted";
    case AgentStatus.Stopped:
      return "text-text-secondary";
    case AgentStatus.Crashed:
      return "text-error";
    default:
      return "text-text-muted";
  }
}
</script>

<template>
  <div class="mt-3 pl-5 border-l-2 border-border">
    <div v-if="agent" class="space-y-2">
      <div class="flex items-center gap-3 text-sm">
        <span class="font-medium text-text-secondary">Agent</span>
        <span :class="agentStatusColor(agent.status)" class="text-xs font-medium">
          {{ agent.status }}
        </span>
        <span v-if="agent.gitBranch" class="text-xs text-text-muted font-mono bg-surface-hover px-1.5 py-0.5 rounded">
          {{ agent.gitBranch }}
        </span>
      </div>

      <div class="flex items-center gap-2 text-xs text-text-muted">
        <span>Container: {{ agent.containerId.slice(0, 12) }}</span>
        <span>Template: {{ agent.templateId }}</span>
      </div>

      <button
        class="text-xs text-primary hover:text-primary-hover transition-colors"
        @click="showLogs = !showLogs"
      >
        {{ showLogs ? "Hide logs" : "Show logs" }}
      </button>

      <AgentLogStream
        v-if="showLogs"
        :agent-id="agent.id"
        :workflow-id="workflowId"
      />
    </div>

    <div v-else class="text-xs text-text-muted">Agent details unavailable</div>
  </div>
</template>
