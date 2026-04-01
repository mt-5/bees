<script setup lang="ts">
import { ref, watch, nextTick, onMounted } from "vue";
import { useApi } from "../../composables/useApi";

const props = defineProps<{
  agentId: string;
  workflowId: string;
}>();

const api = useApi();
const logs = ref<string[]>([]);
const container = ref<HTMLElement | null>(null);

async function fetchLogs() {
  try {
    const data = await api.get<{ lines: string[] }>(
      `/workflows/${props.workflowId}/agents/${props.agentId}/logs`
    );
    logs.value = data.lines ?? [];
    await nextTick();
    scrollToBottom();
  } catch {
    logs.value = ["(Unable to load logs)"];
  }
}

function scrollToBottom() {
  if (container.value) {
    container.value.scrollTop = container.value.scrollHeight;
  }
}

watch(
  () => logs.value.length,
  () => nextTick(scrollToBottom)
);

onMounted(fetchLogs);
</script>

<template>
  <div
    ref="container"
    class="mt-2 bg-background border border-border rounded-lg p-3 font-mono text-xs text-text-secondary overflow-y-auto max-h-48"
  >
    <div v-if="logs.length === 0" class="text-text-muted">No logs yet.</div>
    <div v-for="(line, i) in logs" :key="i" class="whitespace-pre-wrap leading-relaxed">
      {{ line }}
    </div>
  </div>
</template>
