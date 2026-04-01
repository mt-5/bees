<script setup lang="ts">
import { ref, reactive, onMounted, computed } from "vue";
import { useWorkflowsStore } from "../../stores/workflows";
import { useTemplatesStore } from "../../stores/templates";
import { useRouter } from "vue-router";

const emit = defineEmits<{ close: [] }>();

const workflowsStore = useWorkflowsStore();
const templatesStore = useTemplatesStore();
const router = useRouter();

interface TaskEntry {
  name: string;
  templateId: string;
  mode: string;
  dependencies: number[];
  context: string;
}

const form = reactive({
  name: "",
  sourceType: "manual",
});

const tasks = ref<TaskEntry[]>([
  { name: "", templateId: "", mode: "one_shot", dependencies: [], context: "{}" },
]);

const submitting = ref(false);
const error = ref("");

onMounted(() => {
  templatesStore.fetchTemplates();
});

function addTask() {
  tasks.value.push({
    name: "",
    templateId: "",
    mode: "one_shot",
    dependencies: [],
    context: "{}",
  });
}

function removeTask(index: number) {
  if (tasks.value.length <= 1) return;
  tasks.value.splice(index, 1);
  // Clean up dependencies referencing removed or shifted indices
  for (const task of tasks.value) {
    task.dependencies = task.dependencies
      .filter((d) => d !== index)
      .map((d) => (d > index ? d - 1 : d));
  }
}

function toggleDependency(taskIndex: number, depIndex: number) {
  const deps = tasks.value[taskIndex].dependencies;
  const pos = deps.indexOf(depIndex);
  if (pos === -1) {
    deps.push(depIndex);
  } else {
    deps.splice(pos, 1);
  }
}

function getTemplateName(templateId: string): string {
  const t = templatesStore.templates.find((t) => t.id === templateId);
  return t ? t.name : "none";
}

const dependencyPreview = computed(() => {
  return tasks.value
    .map((task, i) => {
      if (task.dependencies.length === 0) return null;
      const depNames = task.dependencies
        .map((d) => tasks.value[d]?.name || `Task ${d + 1}`)
        .join(", ");
      return {
        task: task.name || `Task ${i + 1}`,
        dependsOn: depNames,
      };
    })
    .filter(Boolean) as { task: string; dependsOn: string }[];
});

async function submit() {
  if (!form.name.trim()) {
    error.value = "Workflow name is required.";
    return;
  }

  const validTasks = tasks.value.filter((t) => t.name.trim());
  if (validTasks.length === 0) {
    error.value = "At least one task with a name is required.";
    return;
  }

  // Validate context JSON
  for (const task of validTasks) {
    try {
      JSON.parse(task.context);
    } catch {
      error.value = `Invalid JSON in context for task "${task.name}".`;
      return;
    }
  }

  submitting.value = true;
  error.value = "";
  try {
    const created = await workflowsStore.createWorkflow({
      name: form.name.trim(),
      sourceType: form.sourceType,
      tasks: validTasks.map((t) => ({
        name: t.name.trim(),
      })),
    });
    emit("close");
    router.push(`/workflows/${created.id}`);
  } catch (e: unknown) {
    error.value = e instanceof Error ? e.message : "Failed to create workflow.";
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
        class="relative w-full max-w-3xl mx-4 bg-surface border border-border rounded-2xl shadow-2xl max-h-[90vh] overflow-y-auto"
      >
        <div class="p-6 border-b border-border">
          <h2 class="text-lg font-semibold text-text">Workflow Editor</h2>
        </div>

        <form class="p-6 space-y-5" @submit.prevent="submit">
          <!-- Workflow metadata -->
          <div class="grid grid-cols-2 gap-4">
            <div>
              <label class="block text-sm font-medium text-text-secondary mb-1.5">Workflow Name</label>
              <input
                v-model="form.name"
                type="text"
                placeholder="e.g. Implement auth module"
                class="w-full px-3 py-2 bg-background border border-border rounded-lg text-text text-sm placeholder:text-text-muted focus:outline-none focus:border-primary transition-colors"
              />
            </div>
            <div>
              <label class="block text-sm font-medium text-text-secondary mb-1.5">Source Type</label>
              <select
                v-model="form.sourceType"
                class="w-full px-3 py-2 bg-background border border-border rounded-lg text-text text-sm focus:outline-none focus:border-primary transition-colors"
              >
                <option value="manual">Manual</option>
                <option value="yaml">YAML</option>
              </select>
            </div>
          </div>

          <!-- Tasks -->
          <div>
            <div class="flex items-center justify-between mb-3">
              <label class="text-sm font-medium text-text-secondary">Tasks</label>
              <button
                type="button"
                class="text-xs text-primary hover:text-primary-hover transition-colors"
                @click="addTask"
              >
                + Add task
              </button>
            </div>

            <div class="space-y-4">
              <div
                v-for="(task, index) in tasks"
                :key="index"
                class="bg-background border border-border rounded-xl p-4 space-y-3"
              >
                <div class="flex items-center justify-between">
                  <span class="text-xs font-medium text-text-muted">Task {{ index + 1 }}</span>
                  <button
                    type="button"
                    class="text-text-muted hover:text-error transition-colors text-xs"
                    :class="{ 'opacity-30 pointer-events-none': tasks.length <= 1 }"
                    @click="removeTask(index)"
                  >
                    Remove
                  </button>
                </div>

                <div class="grid grid-cols-2 gap-3">
                  <div>
                    <label class="block text-xs text-text-muted mb-1">Task Name</label>
                    <input
                      v-model="task.name"
                      type="text"
                      :placeholder="`Task ${index + 1}`"
                      class="w-full px-3 py-2 bg-surface border border-border rounded-lg text-text text-sm placeholder:text-text-muted focus:outline-none focus:border-primary transition-colors"
                    />
                  </div>
                  <div>
                    <label class="block text-xs text-text-muted mb-1">Agent Template</label>
                    <select
                      v-model="task.templateId"
                      class="w-full px-3 py-2 bg-surface border border-border rounded-lg text-text text-sm focus:outline-none focus:border-primary transition-colors"
                    >
                      <option value="">No template</option>
                      <option
                        v-for="tpl in templatesStore.templateList"
                        :key="tpl.id"
                        :value="tpl.id"
                      >
                        {{ tpl.name }}
                      </option>
                    </select>
                  </div>
                </div>

                <div>
                  <label class="block text-xs text-text-muted mb-1">Mode</label>
                  <select
                    v-model="task.mode"
                    class="w-full px-3 py-2 bg-surface border border-border rounded-lg text-text text-sm focus:outline-none focus:border-primary transition-colors"
                  >
                    <option value="one_shot">One Shot</option>
                    <option value="guided">Guided</option>
                  </select>
                </div>

                <!-- Dependencies -->
                <div v-if="tasks.length > 1">
                  <label class="block text-xs text-text-muted mb-1">Dependencies</label>
                  <div class="flex flex-wrap gap-2">
                    <template v-for="(otherTask, otherIndex) in tasks" :key="otherIndex">
                      <button
                        v-if="otherIndex !== index"
                        type="button"
                        class="px-2 py-1 text-xs rounded-md border transition-colors"
                        :class="
                          task.dependencies.includes(otherIndex)
                            ? 'bg-primary/15 border-primary/40 text-primary'
                            : 'bg-surface border-border text-text-muted hover:border-text-muted'
                        "
                        @click="toggleDependency(index, otherIndex)"
                      >
                        {{ otherTask.name || `Task ${otherIndex + 1}` }}
                      </button>
                    </template>
                  </div>
                </div>

                <!-- Context -->
                <div>
                  <label class="block text-xs text-text-muted mb-1">Context (JSON)</label>
                  <textarea
                    v-model="task.context"
                    rows="2"
                    placeholder="{}"
                    class="w-full px-3 py-2 bg-surface border border-border rounded-lg text-text text-sm placeholder:text-text-muted focus:outline-none focus:border-primary transition-colors font-mono resize-y"
                  />
                </div>
              </div>
            </div>
          </div>

          <!-- Dependency preview -->
          <div v-if="dependencyPreview.length > 0">
            <label class="block text-sm font-medium text-text-secondary mb-2">Dependency Graph</label>
            <div class="bg-background border border-border rounded-lg p-3 space-y-1">
              <div
                v-for="(dep, i) in dependencyPreview"
                :key="i"
                class="flex items-center gap-2 text-xs"
              >
                <span class="text-text font-medium">{{ dep.task }}</span>
                <svg class="w-3 h-3 text-text-muted" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M13 7l5 5m0 0l-5 5m5-5H6" />
                </svg>
                <span class="text-text-muted">depends on</span>
                <span class="text-primary">{{ dep.dependsOn }}</span>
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
              {{ submitting ? "Creating..." : "Create Workflow" }}
            </button>
          </div>
        </form>
      </div>
    </div>
  </Teleport>
</template>
