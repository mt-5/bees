<script setup lang="ts">
import { computed, ref } from "vue";
import { VueFlow, useVueFlow } from "@vue-flow/core";
import { MiniMap } from "@vue-flow/minimap";
import { Controls } from "@vue-flow/controls";
import { TaskStatus } from "@bees/shared";
import type { Task } from "@bees/shared";
import { buildDagLayout } from "../../lib/dag-layout";
import TaskNode from "./TaskNode.vue";
import StartNode from "./StartNode.vue";
import EndNode from "./EndNode.vue";
import BeeMarker from "./BeeMarker.vue";

import "@vue-flow/core/dist/style.css";
import "@vue-flow/core/dist/theme-default.css";
import "@vue-flow/minimap/dist/style.css";
import "@vue-flow/controls/dist/style.css";

const props = withDefaults(
  defineProps<{
    tasks: Task[];
    workflowName?: string;
    compact?: boolean;
  }>(),
  {
    workflowName: "",
    compact: false,
  }
);

const { nodes, edges } = computed(() => buildDagLayout(props.tasks)).value;

const dagNodes = computed(() => buildDagLayout(props.tasks).nodes);
const dagEdges = computed(() => buildDagLayout(props.tasks).edges);

const flowHeight = computed(() => (props.compact ? "300px" : "400px"));

// Bee markers for running tasks
const beePositions = computed(() => {
  return props.tasks
    .filter((t) => t.status === TaskStatus.Running)
    .map((t) => {
      const node = dagNodes.value.find((n) => n.id === t.id);
      if (!node) return null;
      return {
        id: t.id,
        x: node.position.x + 90,
        y: node.position.y + 36,
      };
    })
    .filter(Boolean) as { id: string; x: number; y: number }[];
});
</script>

<template>
  <div class="factory-view">
    <div v-if="workflowName && !compact" class="factory-view__title">
      {{ workflowName }}
    </div>
    <div class="factory-view__canvas" :style="{ height: flowHeight }">
      <VueFlow
        :nodes="dagNodes"
        :edges="dagEdges"
        :default-viewport="{ zoom: 0.85, x: 40, y: 20 }"
        :min-zoom="0.3"
        :max-zoom="2"
        fit-view-on-init
        :nodes-draggable="false"
        :nodes-connectable="false"
        :elements-selectable="!compact"
      >
        <template #node-task-node="nodeProps">
          <TaskNode v-bind="nodeProps" />
        </template>
        <template #node-start-node="nodeProps">
          <StartNode v-bind="nodeProps" />
        </template>
        <template #node-end-node="nodeProps">
          <EndNode v-bind="nodeProps" />
        </template>

        <MiniMap v-if="!compact" node-color="#3f3f46" mask-color="rgba(0,0,0,0.7)" />
        <Controls v-if="!compact" />

        <!-- Bee markers overlay -->
        <template v-for="bee in beePositions" :key="bee.id">
          <BeeMarker :x="bee.x" :y="bee.y" />
        </template>
      </VueFlow>
    </div>
  </div>
</template>

<style scoped>
.factory-view__title {
  font-size: 14px;
  font-weight: 600;
  color: #fafafa;
  margin-bottom: 8px;
}
.factory-view__canvas {
  background: #080808;
  border-radius: 12px;
  border: 1px solid #27272a;
  overflow: hidden;
  position: relative;
}
</style>

<style>
/* Vue Flow dark theme overrides */
.vue-flow {
  background: #080808 !important;
}
.vue-flow__minimap {
  background: #141414 !important;
  border: 1px solid #27272a !important;
  border-radius: 6px !important;
}
.vue-flow__controls {
  background: #141414 !important;
  border: 1px solid #27272a !important;
  border-radius: 6px !important;
  box-shadow: none !important;
}
.vue-flow__controls-button {
  background: #141414 !important;
  border-color: #27272a !important;
  fill: #a1a1aa !important;
}
.vue-flow__controls-button:hover {
  background: #1a1a1a !important;
}
.vue-flow__edge-path {
  stroke-width: 2;
}
.vue-flow__attribution {
  display: none !important;
}
</style>
