<script setup lang="ts">
import { ref, reactive, onMounted } from "vue";
import type { AgentTemplate } from "@bees/shared";
import { useTemplatesStore } from "../../stores/templates";

const props = defineProps<{
  templateId?: string;
}>();

const emit = defineEmits<{ close: []; saved: [template: AgentTemplate] }>();

const store = useTemplatesStore();

const form = reactive({
  name: "",
  description: "",
  baseImage: "bees-agent:latest",
  mcpTools: "",
  systemPrompt: "",
  defaultGates: "[]",
  resourcesMemoryMb: 2048,
  resourcesCpuShares: 1024,
  resourcesTimeoutMinutes: 30,
  defaultMode: "one_shot",
});

const submitting = ref(false);
const error = ref("");

const isEditing = !!props.templateId;

onMounted(async () => {
  if (props.templateId) {
    const existing = store.templates.find((t) => t.id === props.templateId);
    if (existing) {
      form.name = existing.name;
      form.description = existing.description;
      form.baseImage = existing.baseImage;
      form.mcpTools = existing.mcpTools.join(", ");
      form.systemPrompt = existing.systemPrompt;
      form.defaultGates = JSON.stringify(existing.defaultGates, null, 2);
      const res = existing.resources as Record<string, number>;
      form.resourcesMemoryMb = res.memoryMb ?? 2048;
      form.resourcesCpuShares = res.cpuShares ?? 1024;
      form.resourcesTimeoutMinutes = res.timeoutMinutes ?? 30;
      form.defaultMode = (existing as Record<string, unknown>).defaultMode as string ?? "one_shot";
    }
  }
});

async function submit() {
  if (!form.name.trim()) {
    error.value = "Template name is required.";
    return;
  }

  let parsedGates: unknown;
  try {
    parsedGates = JSON.parse(form.defaultGates);
  } catch {
    error.value = "Default gates must be valid JSON.";
    return;
  }

  const payload = {
    name: form.name.trim(),
    description: form.description.trim(),
    baseImage: form.baseImage.trim(),
    mcpTools: form.mcpTools
      .split(",")
      .map((t) => t.trim())
      .filter(Boolean),
    systemPrompt: form.systemPrompt,
    defaultGates: parsedGates as Record<string, unknown>,
    resources: {
      memoryMb: form.resourcesMemoryMb,
      cpuShares: form.resourcesCpuShares,
      timeoutMinutes: form.resourcesTimeoutMinutes,
    },
  };

  submitting.value = true;
  error.value = "";
  try {
    let result: AgentTemplate;
    if (isEditing && props.templateId) {
      result = await store.updateTemplate(props.templateId, payload);
    } else {
      result = await store.createTemplate(payload as Omit<AgentTemplate, "id">);
    }
    emit("saved", result);
    emit("close");
  } catch (e: unknown) {
    error.value = e instanceof Error ? e.message : "Failed to save template.";
  } finally {
    submitting.value = false;
  }
}
</script>

<template>
  <Teleport to="body">
    <div class="fixed inset-0 z-50 flex items-center justify-center">
      <div class="absolute inset-0 bg-black/60" @click="emit('close')" />
      <div
        class="relative w-full max-w-2xl mx-4 bg-surface border border-border rounded-2xl shadow-2xl max-h-[90vh] overflow-y-auto"
      >
        <div class="p-6 border-b border-border">
          <h2 class="text-lg font-semibold text-text">
            {{ isEditing ? "Edit Template" : "New Template" }}
          </h2>
        </div>

        <form class="p-6 space-y-5" @submit.prevent="submit">
          <div>
            <label class="block text-sm font-medium text-text-secondary mb-1.5">Name</label>
            <input
              v-model="form.name"
              type="text"
              placeholder="e.g. Backend Kotlin Agent"
              class="w-full px-3 py-2 bg-background border border-border rounded-lg text-text text-sm placeholder:text-text-muted focus:outline-none focus:border-primary transition-colors"
            />
          </div>

          <div>
            <label class="block text-sm font-medium text-text-secondary mb-1.5">Description</label>
            <input
              v-model="form.description"
              type="text"
              placeholder="What this agent template does"
              class="w-full px-3 py-2 bg-background border border-border rounded-lg text-text text-sm placeholder:text-text-muted focus:outline-none focus:border-primary transition-colors"
            />
          </div>

          <div class="grid grid-cols-2 gap-4">
            <div>
              <label class="block text-sm font-medium text-text-secondary mb-1.5">Base Image</label>
              <input
                v-model="form.baseImage"
                type="text"
                placeholder="bees-agent:latest"
                class="w-full px-3 py-2 bg-background border border-border rounded-lg text-text text-sm placeholder:text-text-muted focus:outline-none focus:border-primary transition-colors"
              />
            </div>
            <div>
              <label class="block text-sm font-medium text-text-secondary mb-1.5">Default Mode</label>
              <select
                v-model="form.defaultMode"
                class="w-full px-3 py-2 bg-background border border-border rounded-lg text-text text-sm focus:outline-none focus:border-primary transition-colors"
              >
                <option value="one_shot">One Shot</option>
                <option value="guided">Guided</option>
              </select>
            </div>
          </div>

          <div>
            <label class="block text-sm font-medium text-text-secondary mb-1.5">MCP Tools (comma-separated)</label>
            <input
              v-model="form.mcpTools"
              type="text"
              placeholder="github, jira, figma"
              class="w-full px-3 py-2 bg-background border border-border rounded-lg text-text text-sm placeholder:text-text-muted focus:outline-none focus:border-primary transition-colors"
            />
          </div>

          <div>
            <label class="block text-sm font-medium text-text-secondary mb-1.5">System Prompt</label>
            <textarea
              v-model="form.systemPrompt"
              rows="6"
              placeholder="Instructions for the agent..."
              class="w-full px-3 py-2 bg-background border border-border rounded-lg text-text text-sm placeholder:text-text-muted focus:outline-none focus:border-primary transition-colors font-mono resize-y"
            />
          </div>

          <div>
            <label class="block text-sm font-medium text-text-secondary mb-1.5">Default Gates (JSON)</label>
            <textarea
              v-model="form.defaultGates"
              rows="3"
              placeholder='[{"type": "code_review", "position": "end"}]'
              class="w-full px-3 py-2 bg-background border border-border rounded-lg text-text text-sm placeholder:text-text-muted focus:outline-none focus:border-primary transition-colors font-mono resize-y"
            />
          </div>

          <div>
            <label class="block text-sm font-medium text-text-secondary mb-2">Resources</label>
            <div class="grid grid-cols-3 gap-3">
              <div>
                <label class="block text-xs text-text-muted mb-1">Memory (MB)</label>
                <input
                  v-model.number="form.resourcesMemoryMb"
                  type="number"
                  min="256"
                  step="256"
                  class="w-full px-3 py-2 bg-background border border-border rounded-lg text-text text-sm focus:outline-none focus:border-primary transition-colors"
                />
              </div>
              <div>
                <label class="block text-xs text-text-muted mb-1">CPU Shares</label>
                <input
                  v-model.number="form.resourcesCpuShares"
                  type="number"
                  min="256"
                  step="256"
                  class="w-full px-3 py-2 bg-background border border-border rounded-lg text-text text-sm focus:outline-none focus:border-primary transition-colors"
                />
              </div>
              <div>
                <label class="block text-xs text-text-muted mb-1">Timeout (min)</label>
                <input
                  v-model.number="form.resourcesTimeoutMinutes"
                  type="number"
                  min="1"
                  class="w-full px-3 py-2 bg-background border border-border rounded-lg text-text text-sm focus:outline-none focus:border-primary transition-colors"
                />
              </div>
            </div>
          </div>

          <div v-if="error" class="text-error text-sm">{{ error }}</div>

          <div class="flex justify-end gap-3 pt-2">
            <button
              type="button"
              class="px-4 py-2 text-sm text-text-secondary hover:text-text transition-colors"
              @click="emit('close')"
            >
              Cancel
            </button>
            <button
              type="submit"
              :disabled="submitting"
              class="px-4 py-2 bg-primary text-background font-semibold text-sm rounded-lg hover:bg-primary-hover transition-colors disabled:opacity-50"
            >
              {{ submitting ? "Saving..." : isEditing ? "Update" : "Create" }}
            </button>
          </div>
        </form>
      </div>
    </div>
  </Teleport>
</template>
