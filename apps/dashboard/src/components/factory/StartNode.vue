<script setup lang="ts">
import { Handle, Position } from "@vue-flow/core";
</script>

<template>
  <div class="start-node">
    <span class="start-node__label">Start</span>
    <Handle type="source" :position="Position.Right" />
  </div>
</template>

<style scoped>
.start-node {
  width: 48px;
  height: 48px;
  border-radius: 50%;
  border: 2px solid #cbfb00;
  background: #141414;
  display: flex;
  align-items: center;
  justify-content: center;
}
.start-node__label {
  font-size: 10px;
  color: #cbfb00;
  font-weight: 600;
  text-transform: uppercase;
  letter-spacing: 0.05em;
}
</style>
