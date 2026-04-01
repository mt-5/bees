<script setup lang="ts">
import { onMounted, computed } from "vue";
import { useRouter } from "vue-router";
import { useWorkflowsStore } from "../stores/workflows";
import { WorkflowStatus } from "@bees/shared";
import FactoryView from "../components/factory/FactoryView.vue";

const router = useRouter();
const store = useWorkflowsStore();

onMounted(() => {
  store.fetchWorkflows();
});

const activeWorkflows = computed(() =>
  store.workflowList.filter(
    (w) =>
      w.status === WorkflowStatus.Running ||
      w.status === WorkflowStatus.PausedAtGate
  )
);

function goToWorkflow(id: string) {
  router.push(`/workflows/${id}`);
}
</script>

<template>
  <div>
    <h1 class="text-2xl font-bold text-text mb-6">Factory Floor</h1>

    <div v-if="store.loading && store.workflowList.length === 0" class="text-text-muted text-sm">
      Loading workflows...
    </div>

    <div v-else-if="activeWorkflows.length === 0" class="factory-welcome">
      <div class="factory-welcome__icon">
        <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="#CBFB00" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">
          <circle cx="12" cy="12" r="10" />
          <path d="M8 12l2 2 4-4" />
        </svg>
      </div>
      <h2 class="text-lg font-semibold text-text mt-4">No active workflows</h2>
      <p class="text-text-muted text-sm mt-1">
        Create a workflow to see your bees at work on the factory floor.
      </p>
      <button
        class="mt-4 px-4 py-2 text-sm font-medium bg-primary text-background rounded-lg hover:bg-primary-hover transition-colors"
        @click="router.push('/workflows')"
      >
        Go to Workflows
      </button>
    </div>

    <div v-else class="factory-grid">
      <div
        v-for="workflow in activeWorkflows"
        :key="workflow.id"
        class="factory-grid__item"
        @click="goToWorkflow(workflow.id)"
      >
        <div class="factory-grid__header">
          <span class="factory-grid__name">{{ workflow.name }}</span>
          <span
            class="factory-grid__status"
            :class="{
              'factory-grid__status--running': workflow.status === WorkflowStatus.Running,
              'factory-grid__status--paused': workflow.status === WorkflowStatus.PausedAtGate,
            }"
          >
            {{ workflow.status.replace('_', ' ') }}
          </span>
        </div>
        <FactoryView
          :tasks="(workflow as any).tasks ?? []"
          :compact="true"
        />
      </div>
    </div>
  </div>
</template>

<style scoped>
.factory-welcome {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 80px 20px;
  text-align: center;
}
.factory-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(500px, 1fr));
  gap: 20px;
}
.factory-grid__item {
  border: 1px solid #27272a;
  border-radius: 12px;
  background: #141414;
  padding: 16px;
  cursor: pointer;
  transition: border-color 0.2s;
}
.factory-grid__item:hover {
  border-color: #cbfb00;
}
.factory-grid__header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 10px;
}
.factory-grid__name {
  font-size: 14px;
  font-weight: 600;
  color: #fafafa;
}
.factory-grid__status {
  font-size: 10px;
  font-weight: 600;
  text-transform: uppercase;
  letter-spacing: 0.05em;
  padding: 2px 8px;
  border-radius: 4px;
  color: #a1a1aa;
  background: #1a1a1a;
}
.factory-grid__status--running {
  color: #cbfb00;
  background: rgba(203, 251, 0, 0.1);
}
.factory-grid__status--paused {
  color: #f59e0b;
  background: rgba(245, 158, 11, 0.1);
}
</style>
