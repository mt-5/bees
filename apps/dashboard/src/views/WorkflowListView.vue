<script setup lang="ts">
import { onMounted, ref } from "vue";
import { useWorkflowsStore } from "../stores/workflows";
import { WorkflowStatus } from "@bees/shared";
import CreateWorkflowDialog from "../components/workflows/CreateWorkflowDialog.vue";

const store = useWorkflowsStore();
const showCreate = ref(false);

onMounted(() => {
  store.fetchWorkflows();
});

function statusColor(status: WorkflowStatus): string {
  switch (status) {
    case WorkflowStatus.Running:
      return "text-primary bg-primary/10 border-primary/30";
    case WorkflowStatus.PausedAtGate:
      return "text-warning bg-warning/10 border-warning/30";
    case WorkflowStatus.Completed:
      return "text-success bg-success/10 border-success/30";
    case WorkflowStatus.Failed:
      return "text-error bg-error/10 border-error/30";
    default:
      return "text-text-muted bg-surface-hover border-border";
  }
}

function formatTime(iso: string): string {
  return new Date(iso).toLocaleString();
}
</script>

<template>
  <div>
    <div class="flex items-center justify-between mb-8">
      <div>
        <h1 class="text-2xl font-bold text-text">Workflows</h1>
        <p class="text-text-muted text-sm mt-1">Manage your AI orchestration workflows</p>
      </div>
      <button
        class="px-4 py-2 bg-primary text-background font-semibold text-sm rounded-lg hover:bg-primary-hover transition-colors"
        @click="showCreate = true"
      >
        New Workflow
      </button>
    </div>

    <div v-if="store.loading" class="text-text-muted text-sm">Loading workflows...</div>

    <div v-else-if="store.workflowList.length === 0" class="text-center py-20">
      <div class="text-4xl mb-4">📋</div>
      <p class="text-text-muted">No workflows yet. Create your first one.</p>
    </div>

    <div v-else class="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
      <router-link
        v-for="workflow in store.workflowList"
        :key="workflow.id"
        :to="`/workflows/${workflow.id}`"
        class="block border border-border rounded-xl bg-surface p-5 hover:bg-surface-hover transition-colors group"
      >
        <div class="flex items-start justify-between mb-3">
          <h3 class="font-semibold text-text group-hover:text-primary transition-colors truncate mr-2">
            {{ workflow.name }}
          </h3>
          <span
            class="shrink-0 text-xs font-medium px-2 py-0.5 rounded-full border"
            :class="statusColor(workflow.status)"
          >
            {{ workflow.status.replace("_", " ") }}
          </span>
        </div>
        <div class="flex items-center gap-4 text-xs text-text-muted">
          <span>{{ workflow.sourceType }}</span>
          <span>{{ workflow.tokensUsed.toLocaleString() }} tokens</span>
        </div>
        <div class="text-xs text-text-muted mt-2">
          {{ formatTime(workflow.createdAt) }}
        </div>
      </router-link>
    </div>

    <CreateWorkflowDialog v-if="showCreate" @close="showCreate = false" />
  </div>
</template>
