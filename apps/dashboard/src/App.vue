<script setup lang="ts">
import { RouterView } from 'vue-router'
</script>

<template>
  <div class="flex min-h-screen bg-background text-text font-sans">
    <!-- Sidebar -->
    <aside class="w-64 border-r border-border bg-surface flex flex-col">
      <div class="p-6 border-b border-border">
        <h1 class="text-xl font-bold text-primary">🐝 Bees</h1>
        <p class="text-sm text-text-muted mt-1">AI Orchestration</p>
      </div>
      <nav class="flex-1 p-4">
        <router-link to="/" class="block px-3 py-2 rounded-lg text-sm text-text-secondary hover:text-text hover:bg-surface-hover transition-colors">
          Factory
        </router-link>
      </nav>
    </aside>

    <!-- Main content -->
    <main class="flex-1 p-8">
      <RouterView />
    </main>
  </div>
</template>
