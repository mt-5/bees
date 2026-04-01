<script setup lang="ts">
import { computed } from "vue";
import { Handle, Position } from "@vue-flow/core";
import { TaskStatus } from "@bees/shared";

const props = defineProps<{
  data: {
    label: string;
    status: TaskStatus;
    agentId: string | null;
  };
}>();

const borderColor = computed(() => {
  switch (props.data.status) {
    case TaskStatus.Running:
      return "#CBFB00";
    case TaskStatus.WaitingGate:
    case TaskStatus.WaitingAnswer:
    case TaskStatus.Queued:
      return "#f59e0b";
    case TaskStatus.Completed:
      return "#22c55e";
    case TaskStatus.Failed:
      return "#ef4444";
    default:
      return "#3f3f46";
  }
});

const statusLabel = computed(() => props.data.status.replace(/_/g, " "));

const isRunning = computed(() => props.data.status === TaskStatus.Running);
</script>

<template>
  <div
    class="task-node"
    :class="{ 'task-node--running': isRunning }"
    :style="{ borderColor }"
  >
    <Handle type="target" :position="Position.Left" />

    <div class="task-node__name">{{ data.label }}</div>
    <div class="task-node__meta">
      <span class="task-node__badge" :style="{ background: borderColor }">
        {{ statusLabel }}
      </span>
      <span v-if="data.agentId" class="task-node__agent">
        agent
      </span>
    </div>

    <Handle type="source" :position="Position.Right" />
  </div>
</template>

<style scoped>
.task-node {
  width: 180px;
  min-height: 72px;
  background: #141414;
  border: 2px solid #3f3f46;
  border-radius: 12px;
  padding: 10px 14px;
  display: flex;
  flex-direction: column;
  gap: 6px;
  cursor: pointer;
  transition: box-shadow 0.2s;
}
.task-node:hover {
  box-shadow: 0 0 12px rgba(203, 251, 0, 0.15);
}
.task-node--running {
  animation: pulse-glow 2s ease-in-out infinite;
}
.task-node__name {
  font-size: 12px;
  font-weight: 600;
  color: #fafafa;
  line-height: 1.3;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.task-node__meta {
  display: flex;
  align-items: center;
  gap: 6px;
}
.task-node__badge {
  font-size: 9px;
  font-weight: 600;
  text-transform: uppercase;
  letter-spacing: 0.05em;
  color: #0a0a0a;
  padding: 1px 6px;
  border-radius: 4px;
}
.task-node__agent {
  font-size: 9px;
  color: #a1a1aa;
}

@keyframes pulse-glow {
  0%, 100% {
    box-shadow: 0 0 4px rgba(203, 251, 0, 0.2);
  }
  50% {
    box-shadow: 0 0 20px rgba(203, 251, 0, 0.5);
  }
}
</style>
