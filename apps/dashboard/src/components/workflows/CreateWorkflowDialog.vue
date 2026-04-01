<script setup lang="ts">
import { ref, reactive } from "vue";
import { useWorkflowsStore } from "../../stores/workflows";
import { useRouter } from "vue-router";

const emit = defineEmits<{ close: [] }>();

const store = useWorkflowsStore();
const router = useRouter();

const form = reactive({
  name: "",
  sourceType: "manual",
  jiraUrl: "",
  tasks: [{ name: "" }],
});

const submitting = ref(false);
const error = ref("");
const decomposing = ref(false);

function addTask() {
  form.tasks.push({ name: "" });
}

function removeTask(index: number) {
  if (form.tasks.length > 1) {
    form.tasks.splice(index, 1);
  }
}

async function submit() {
  if (!form.name.trim()) {
    error.value = "Workflow name is required.";
    return;
  }

  if (form.sourceType === "jira") {
    if (!form.jiraUrl.trim()) {
      error.value = "Jira URL is required.";
      return;
    }

    submitting.value = true;
    decomposing.value = true;
    error.value = "";
    try {
      const created = await store.createWorkflow({
        name: form.name.trim(),
        sourceType: "jira",
        sourceRef: form.jiraUrl.trim(),
      });
      emit("close");
      router.push(`/workflows/${created.id}`);
    } catch (e: unknown) {
      error.value = e instanceof Error ? e.message : "Failed to create workflow.";
    } finally {
      submitting.value = false;
      decomposing.value = false;
    }
    return;
  }

  const validTasks = form.tasks.filter((t) => t.name.trim());
  if (validTasks.length === 0) {
    error.value = "At least one task is required.";
    return;
  }

  submitting.value = true;
  error.value = "";
  try {
    const created = await store.createWorkflow({
      name: form.name.trim(),
      sourceType: form.sourceType,
      tasks: validTasks.map((t) => ({ name: t.name.trim() })),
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
        class="relative w-full max-w-lg mx-4 bg-surface border border-border rounded-2xl shadow-2xl"
      >
        <div class="p-6 border-b border-border">
          <h2 class="text-lg font-semibold text-text">Create Workflow</h2>
        </div>

        <form class="p-6 space-y-5" @submit.prevent="submit">
          <div>
            <label class="block text-sm font-medium text-text-secondary mb-1.5">Name</label>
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
              <option value="jira">Jira</option>
              <option value="linear">Linear</option>
            </select>
          </div>

          <!-- Jira URL input (shown when source type is "jira") -->
          <div v-if="form.sourceType === 'jira'">
            <label class="block text-sm font-medium text-text-secondary mb-1.5">Jira URL</label>
            <input
              v-model="form.jiraUrl"
              type="url"
              placeholder="https://company.atlassian.net/browse/PROJ-123"
              class="w-full px-3 py-2 bg-background border border-border rounded-lg text-text text-sm placeholder:text-text-muted focus:outline-none focus:border-primary transition-colors"
            />
            <p class="mt-1.5 text-xs text-text-muted">
              Paste a Jira ticket URL. The AI will automatically decompose it into tasks.
            </p>
          </div>

          <!-- Manual task list (shown for non-jira sources) -->
          <div v-else>
            <div class="flex items-center justify-between mb-1.5">
              <label class="text-sm font-medium text-text-secondary">Tasks</label>
              <button
                type="button"
                class="text-xs text-primary hover:text-primary-hover transition-colors"
                @click="addTask"
              >
                + Add task
              </button>
            </div>
            <div class="space-y-2">
              <div
                v-for="(task, index) in form.tasks"
                :key="index"
                class="flex items-center gap-2"
              >
                <input
                  v-model="task.name"
                  type="text"
                  :placeholder="`Task ${index + 1}`"
                  class="flex-1 px-3 py-2 bg-background border border-border rounded-lg text-text text-sm placeholder:text-text-muted focus:outline-none focus:border-primary transition-colors"
                />
                <button
                  type="button"
                  class="text-text-muted hover:text-error transition-colors text-sm px-2"
                  :class="{ 'opacity-30 pointer-events-none': form.tasks.length <= 1 }"
                  @click="removeTask(index)"
                >
                  ✕
                </button>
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
              {{ decomposing ? "Decomposing with AI..." : submitting ? "Creating..." : "Create" }}
            </button>
          </div>
        </form>
      </div>
    </div>
  </Teleport>
</template>
