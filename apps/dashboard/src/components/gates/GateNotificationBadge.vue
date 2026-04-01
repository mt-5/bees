<script setup lang="ts">
import { onMounted } from "vue";
import { useGatesStore } from "../../stores/gates";

const store = useGatesStore();

onMounted(() => {
  store.fetchPendingGates();
});
</script>

<template>
  <span
    v-if="store.pendingGates.length > 0"
    class="inline-flex items-center justify-center min-w-5 h-5 px-1.5 text-xs font-bold bg-warning text-background rounded-full"
  >
    {{ store.pendingGates.length }}
  </span>
</template>
