<script setup lang="ts">
import { onMounted } from "vue";
import { RouterView, RouterLink, useRoute } from "vue-router";
import { useBeesSocket } from "./composables/useBeesSocket";
import GateNotificationBadge from "./components/gates/GateNotificationBadge.vue";

const route = useRoute();

onMounted(() => {
  useBeesSocket();
});

const navItems = [
  { to: "/", label: "Factory", exact: true },
  { to: "/workflows", label: "Workflows" },
  { to: "/templates", label: "Templates" },
];

function isActive(item: { to: string; exact?: boolean }): boolean {
  if (item.exact) return route.path === item.to;
  return route.path.startsWith(item.to);
}
</script>

<template>
  <div class="flex min-h-screen bg-background text-text font-sans">
    <!-- Sidebar -->
    <aside class="w-64 border-r border-border bg-surface flex flex-col">
      <div class="p-6 border-b border-border">
        <h1 class="text-xl font-bold text-primary">🐝 Bees</h1>
        <p class="text-sm text-text-muted mt-1">AI Orchestration</p>
      </div>
      <nav class="flex-1 p-4 space-y-1">
        <RouterLink
          v-for="item in navItems"
          :key="item.to"
          :to="item.to"
          class="flex items-center justify-between px-3 py-2 rounded-lg text-sm transition-colors"
          :class="
            isActive(item)
              ? 'text-primary bg-primary/10'
              : 'text-text-secondary hover:text-text hover:bg-surface-hover'
          "
        >
          <span>{{ item.label }}</span>
          <GateNotificationBadge v-if="item.label === 'Workflows'" />
        </RouterLink>
      </nav>
      <div class="p-4 border-t border-border">
        <div class="text-xs text-text-muted">Bees Dashboard v0.1</div>
      </div>
    </aside>

    <!-- Main content -->
    <main class="flex-1 p-8 overflow-y-auto">
      <RouterView />
    </main>
  </div>
</template>
