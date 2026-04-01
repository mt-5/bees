import { defineStore } from "pinia";
import { ref, computed } from "vue";
import type { Workflow, Task, Agent, Gate, Event } from "@bees/shared";
import { EventType } from "@bees/shared";
import { useApi } from "../composables/useApi";

export interface WorkflowDetail extends Workflow {
  tasks: Task[];
  agents: Agent[];
  gates: Gate[];
}

export const useWorkflowsStore = defineStore("workflows", () => {
  const api = useApi();

  const workflows = ref<Map<string, Workflow>>(new Map());
  const currentWorkflow = ref<WorkflowDetail | null>(null);
  const loading = ref(false);

  const workflowList = computed(() => Array.from(workflows.value.values()));

  async function fetchWorkflows() {
    loading.value = true;
    try {
      const list = await api.get<Workflow[]>("/workflows");
      const map = new Map<string, Workflow>();
      for (const w of list) map.set(w.id, w);
      workflows.value = map;
    } finally {
      loading.value = false;
    }
  }

  async function fetchWorkflow(id: string) {
    loading.value = true;
    try {
      const detail = await api.get<WorkflowDetail>(`/workflows/${id}`);
      currentWorkflow.value = detail;
      workflows.value.set(id, detail);
    } finally {
      loading.value = false;
    }
  }

  async function createWorkflow(data: { name: string; sourceType: string; tasks: { name: string }[] }) {
    const created = await api.post<Workflow>("/workflows", data);
    workflows.value.set(created.id, created);
    return created;
  }

  async function deleteWorkflow(id: string) {
    await api.del(`/workflows/${id}`);
    workflows.value.delete(id);
    if (currentWorkflow.value?.id === id) {
      currentWorkflow.value = null;
    }
  }

  function handleEvent(event: Event) {
    const payload = event.payload as Record<string, unknown>;
    const type = payload.type as string;

    // Refresh the relevant workflow to get latest state
    if (currentWorkflow.value?.id === event.workflowId) {
      fetchWorkflow(event.workflowId);
    }

    // For list-level updates
    if (
      type === EventType.WorkflowCreated ||
      type === EventType.WorkflowCompleted
    ) {
      fetchWorkflows();
    }
  }

  return {
    workflows,
    currentWorkflow,
    loading,
    workflowList,
    fetchWorkflows,
    fetchWorkflow,
    createWorkflow,
    deleteWorkflow,
    handleEvent,
  };
});
