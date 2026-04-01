<script setup lang="ts">
import { ref, onMounted } from "vue";
import { useTemplatesStore } from "../stores/templates";
import TemplateEditor from "../components/workflows/TemplateEditor.vue";

const store = useTemplatesStore();

const showEditor = ref(false);
const editingTemplateId = ref<string | undefined>(undefined);

onMounted(() => {
  store.fetchTemplates();
});

function openNew() {
  editingTemplateId.value = undefined;
  showEditor.value = true;
}

function openEdit(id: string) {
  editingTemplateId.value = id;
  showEditor.value = true;
}

function closeEditor() {
  showEditor.value = false;
  editingTemplateId.value = undefined;
}

async function confirmDelete(id: string, name: string) {
  if (!confirm(`Delete template "${name}"?`)) return;
  await store.deleteTemplate(id);
}

function formatTools(tools: string[]): string {
  return tools.length > 0 ? tools.join(", ") : "none";
}

function formatResources(resources: Record<string, unknown>): string {
  const parts: string[] = [];
  if (resources.memoryMb) parts.push(`${resources.memoryMb}MB`);
  if (resources.cpuShares) parts.push(`${resources.cpuShares} CPU`);
  if (resources.timeoutMinutes) parts.push(`${resources.timeoutMinutes}m`);
  return parts.join(" / ") || "default";
}
</script>

<template>
  <div class="space-y-6">
    <div class="flex items-center justify-between">
      <div>
        <h1 class="text-2xl font-bold text-text">Agent Templates</h1>
        <p class="text-sm text-text-muted mt-1">
          Manage reusable agent configurations for your workflows.
        </p>
      </div>
      <button
        class="px-4 py-2 bg-primary text-background font-semibold text-sm rounded-lg hover:bg-primary-hover transition-colors"
        @click="openNew"
      >
        + New Template
      </button>
    </div>

    <div v-if="store.loading" class="flex items-center justify-center py-20">
      <div class="text-text-muted text-sm">Loading templates...</div>
    </div>

    <div
      v-else-if="store.templateList.length === 0"
      class="flex items-center justify-center py-20"
    >
      <div class="text-center">
        <div class="text-4xl mb-4">&#x1F9E9;</div>
        <h2 class="text-lg font-semibold text-text mb-1">No templates yet</h2>
        <p class="text-sm text-text-muted mb-4">
          Create your first agent template to get started.
        </p>
        <button
          class="px-4 py-2 bg-primary text-background font-semibold text-sm rounded-lg hover:bg-primary-hover transition-colors"
          @click="openNew"
        >
          + New Template
        </button>
      </div>
    </div>

    <div v-else class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
      <div
        v-for="template in store.templateList"
        :key="template.id"
        class="bg-surface border border-border rounded-xl p-5 hover:border-primary/40 transition-colors cursor-pointer group"
        @click="openEdit(template.id)"
      >
        <div class="flex items-start justify-between mb-3">
          <h3 class="text-sm font-semibold text-text group-hover:text-primary transition-colors truncate mr-2">
            {{ template.name }}
          </h3>
          <div class="flex items-center gap-1 shrink-0">
            <button
              class="p-1 text-text-muted hover:text-text transition-colors"
              title="Edit"
              @click.stop="openEdit(template.id)"
            >
              <svg class="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
              </svg>
            </button>
            <button
              class="p-1 text-text-muted hover:text-error transition-colors"
              title="Delete"
              @click.stop="confirmDelete(template.id, template.name)"
            >
              <svg class="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
              </svg>
            </button>
          </div>
        </div>

        <p v-if="template.description" class="text-xs text-text-muted mb-3 line-clamp-2">
          {{ template.description }}
        </p>

        <div class="space-y-2 text-xs">
          <div class="flex items-center gap-2">
            <span class="text-text-muted">Image:</span>
            <span class="text-text-secondary font-mono bg-surface-hover px-1.5 py-0.5 rounded">
              {{ template.baseImage }}
            </span>
          </div>

          <div class="flex items-center gap-2">
            <span class="text-text-muted">Tools:</span>
            <div class="flex flex-wrap gap-1">
              <span
                v-if="template.mcpTools.length > 0"
                v-for="tool in template.mcpTools"
                :key="tool"
                class="text-primary bg-primary/10 px-1.5 py-0.5 rounded font-mono"
              >
                {{ tool }}
              </span>
              <span v-else class="text-text-muted">none</span>
            </div>
          </div>

          <div class="flex items-center gap-2">
            <span class="text-text-muted">Resources:</span>
            <span class="text-text-secondary">{{ formatResources(template.resources) }}</span>
          </div>
        </div>
      </div>
    </div>

    <TemplateEditor
      v-if="showEditor"
      :template-id="editingTemplateId"
      @close="closeEditor"
      @saved="closeEditor"
    />
  </div>
</template>
