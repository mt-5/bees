<script setup lang="ts">
import { onMounted, onUnmounted, computed } from "vue";
import { useRoute, useRouter } from "vue-router";
import { useWorkflowsStore } from "../stores/workflows";
import { useBeesSocket } from "../composables/useBeesSocket";
import { WorkflowStatus, TaskStatus, TaskMode, GateStatus } from "@bees/shared";
import AgentCard from "../components/agents/AgentCard.vue";
import AgentQuestionPanel from "../components/agents/AgentQuestionPanel.vue";
import GatePanel from "../components/gates/GatePanel.vue";
import FactoryView from "../components/factory/FactoryView.vue";

const route = useRoute();
const router = useRouter();
const store = useWorkflowsStore();
const { subscribe, unsubscribe } = useBeesSocket();

const workflowId = computed(() => route.params.id as string);

onMounted(() => {
  store.fetchWorkflow(workflowId.value);
  subscribe(workflowId.value);
});

onUnmounted(() => {
  unsubscribe();
});

const workflow = computed(() => store.currentWorkflow);

const pendingGates = computed(() =>
  (workflow.value?.gates ?? []).filter(
    (g) => g.status === GateStatus.Pending || g.status === GateStatus.Waiting
  )
);

function taskHasQuestions(taskId: string): boolean {
  const qs = store.questions.get(taskId);
  return qs !== undefined && qs.length > 0;
}

function shouldShowQuestionPanel(task: { id: string; mode: TaskMode; status: TaskStatus }): boolean {
  return (
    task.mode === TaskMode.Guided &&
    (task.status === TaskStatus.WaitingAnswer || taskHasQuestions(task.id))
  );
}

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

function taskStatusColor(status: TaskStatus): string {
  switch (status) {
    case TaskStatus.Running:
      return "bg-primary";
    case TaskStatus.WaitingGate:
    case TaskStatus.WaitingAnswer:
      return "bg-warning";
    case TaskStatus.Completed:
      return "bg-success";
    case TaskStatus.Failed:
      return "bg-error";
    default:
      return "bg-text-muted";
  }
}

async function handleDelete() {
  if (!workflow.value) return;
  if (!confirm("Are you sure you want to delete this workflow?")) return;
  await store.deleteWorkflow(workflow.value.id);
  router.push("/workflows");
}
</script>

<template>
  <div>
    <button
      class="text-sm text-text-muted hover:text-text transition-colors mb-6 flex items-center gap-1"
      @click="router.push('/workflows')"
    >
      &larr; Back to workflows
    </button>

    <div v-if="store.loading && !workflow" class="text-text-muted text-sm">Loading...</div>

    <template v-else-if="workflow">
      <div class="flex items-start justify-between mb-8">
        <div>
          <div class="flex items-center gap-3 mb-1">
            <h1 class="text-2xl font-bold text-text">{{ workflow.name }}</h1>
            <span
              class="text-xs font-medium px-2 py-0.5 rounded-full border"
              :class="statusColor(workflow.status)"
            >
              {{ workflow.status.replace('_', ' ') }}
            </span>
          </div>
          <div class="flex items-center gap-4 text-sm text-text-muted">
            <span>Source: {{ workflow.sourceType }}</span>
            <span>{{ workflow.tokensUsed.toLocaleString() }} tokens</span>
            <span>{{ new Date(workflow.createdAt).toLocaleString() }}</span>
          </div>
        </div>
        <button
          class="px-3 py-1.5 text-sm text-error border border-error/30 rounded-lg hover:bg-error/10 transition-colors"
          @click="handleDelete"
        >
          Delete
        </button>
      </div>

      <!-- Factory View -->
      <div v-if="workflow.tasks.length > 0" class="mb-8">
        <FactoryView
          :tasks="workflow.tasks"
          :workflow-name="workflow.name"
        />
      </div>

      <!-- Gates requiring attention -->
      <div v-if="pendingGates.length > 0" class="mb-8">
        <h2 class="text-lg font-semibold text-text mb-4">Gates Awaiting Review</h2>
        <div class="space-y-3">
          <GatePanel v-for="gate in pendingGates" :key="gate.id" :gate="gate" />
        </div>
      </div>

      <!-- Tasks -->
      <div>
        <h2 class="text-lg font-semibold text-text mb-4">
          Tasks
          <span class="text-text-muted font-normal text-sm ml-2">
            ({{ workflow.tasks.length }})
          </span>
        </h2>

        <div v-if="workflow.tasks.length === 0" class="text-text-muted text-sm">
          No tasks decomposed yet.
        </div>

        <div class="space-y-3">
          <div
            v-for="task in workflow.tasks"
            :key="task.id"
            class="border border-border rounded-xl bg-surface p-5"
          >
            <div class="flex items-center gap-3 mb-3">
              <div class="w-2 h-2 rounded-full shrink-0" :class="taskStatusColor(task.status)" />
              <h3 class="font-medium text-text">{{ task.name }}</h3>
              <span class="text-xs text-text-muted px-2 py-0.5 bg-surface-hover rounded">
                {{ task.status.replace('_', ' ') }}
              </span>
              <span v-if="task.mode" class="text-xs text-text-muted px-2 py-0.5 bg-surface-hover rounded">
                {{ task.mode.replace('_', ' ') }}
              </span>
            </div>

            <AgentCard
              v-if="task.agentId"
              :task="task"
              :agent="workflow.agents.find((a) => a.id === task.agentId) ?? null"
              :gates="workflow.gates.filter((g) => g.taskId === task.id)"
              :workflow-id="workflow.id"
            />

            <div v-else class="text-xs text-text-muted">No agent assigned</div>

            <AgentQuestionPanel
              v-if="shouldShowQuestionPanel(task)"
              :task-id="task.id"
              :workflow-id="workflow.id"
            />
          </div>
        </div>
      </div>
    </template>

    <div v-else class="text-text-muted text-sm">Workflow not found.</div>
  </div>
</template>
