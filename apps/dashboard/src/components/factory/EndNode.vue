<script setup lang="ts">
import { Handle, Position } from "@vue-flow/core";
</script>

<template>
  <div class="end-node">
    <span class="end-node__label">Done</span>
    <Handle type="target" :position="Position.Left" />
  </div>
</template>

<style scoped>
.end-node {
  width: 48px;
  height: 48px;
  border-radius: 50%;
  border: 2px solid #cbfb00;
  background: #141414;
  display: flex;
  align-items: center;
  justify-content: center;
}
.end-node__label {
  font-size: 10px;
  color: #cbfb00;
  font-weight: 600;
  text-transform: uppercase;
  letter-spacing: 0.05em;
}
</style>
