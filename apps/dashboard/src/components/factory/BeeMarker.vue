<script setup lang="ts">
defineProps<{
  x: number;
  y: number;
}>();
</script>

<template>
  <div
    class="bee-marker"
    :style="{ left: `${x}px`, top: `${y}px` }"
  />
</template>

<style scoped>
.bee-marker {
  position: absolute;
  width: 12px;
  height: 12px;
  border-radius: 50%;
  background: #cbfb00;
  z-index: 10;
  pointer-events: none;
  transform: translate(-50%, -50%);
  animation: bee-pulse 1.5s ease-in-out infinite;
}

@keyframes bee-pulse {
  0%, 100% {
    box-shadow: 0 0 4px 2px rgba(203, 251, 0, 0.3);
  }
  50% {
    box-shadow: 0 0 12px 6px rgba(203, 251, 0, 0.6);
  }
}
</style>
