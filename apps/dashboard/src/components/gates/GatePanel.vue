<script setup lang="ts">
import { ref } from "vue";
import type { Gate } from "@bees/shared";
import { useGatesStore } from "../../stores/gates";

const props = defineProps<{
  gate: Gate;
}>();

const gatesStore = useGatesStore();
const feedback = ref("");
const processing = ref(false);

async function approve() {
  processing.value = true;
  try {
    await gatesStore.approveGate(props.gate.id, feedback.value ? { feedback: feedback.value } : undefined);
  } finally {
    processing.value = false;
  }
}

async function reject() {
  processing.value = true;
  try {
    await gatesStore.rejectGate(props.gate.id, { feedback: feedback.value });
  } finally {
    processing.value = false;
  }
}
</script>

<template>
  <div class="border border-warning/30 bg-warning/5 rounded-xl p-5">
    <div class="flex items-center gap-3 mb-3">
      <div class="w-2 h-2 rounded-full bg-warning animate-pulse" />
      <span class="font-medium text-text">Gate: {{ gate.type }}</span>
      <span class="text-xs text-warning font-medium px-2 py-0.5 bg-warning/10 rounded-full border border-warning/30">
        {{ gate.status }}
      </span>
    </div>

    <div v-if="Object.keys(gate.payload).length > 0" class="mb-4">
      <div class="text-xs text-text-muted mb-1">Payload</div>
      <pre class="text-xs text-text-secondary bg-background border border-border rounded-lg p-3 overflow-x-auto font-mono">{{ JSON.stringify(gate.payload, null, 2) }}</pre>
    </div>

    <div class="mb-4">
      <textarea
        v-model="feedback"
        placeholder="Feedback or resolution notes (optional for approve, recommended for reject)"
        rows="2"
        class="w-full px-3 py-2 bg-background border border-border rounded-lg text-text text-sm placeholder:text-text-muted focus:outline-none focus:border-primary transition-colors resize-none"
      />
    </div>

    <div class="flex items-center gap-3">
      <button
        :disabled="processing"
        class="px-4 py-2 bg-primary text-background font-semibold text-sm rounded-lg hover:bg-primary-hover transition-colors disabled:opacity-50"
        @click="approve"
      >
        Approve
      </button>
      <button
        :disabled="processing"
        class="px-4 py-2 text-sm text-error border border-error/30 rounded-lg hover:bg-error/10 transition-colors disabled:opacity-50"
        @click="reject"
      >
        Reject
      </button>
    </div>
  </div>
</template>
