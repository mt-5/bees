import { defineStore } from "pinia";
import { ref, computed } from "vue";
import { EventType } from "@bees/shared";
import { useApi } from "../composables/useApi";
export const useWorkflowsStore = defineStore("workflows", () => {
    const api = useApi();
    const workflows = ref(new Map());
    const currentWorkflow = ref(null);
    const loading = ref(false);
    const questions = ref(new Map());
    const workflowList = computed(() => Array.from(workflows.value.values()));
    async function fetchWorkflows() {
        loading.value = true;
        try {
            const list = await api.get("/workflows");
            const map = new Map();
            for (const w of list)
                map.set(w.id, w);
            workflows.value = map;
        }
        finally {
            loading.value = false;
        }
    }
    async function fetchWorkflow(id) {
        loading.value = true;
        try {
            const detail = await api.get(`/workflows/${id}`);
            currentWorkflow.value = detail;
            workflows.value.set(id, detail);
        }
        finally {
            loading.value = false;
        }
    }
    async function createWorkflow(data) {
        const created = await api.post("/workflows", data);
        workflows.value.set(created.id, created);
        return created;
    }
    async function deleteWorkflow(id) {
        await api.del(`/workflows/${id}`);
        workflows.value.delete(id);
        if (currentWorkflow.value?.id === id) {
            currentWorkflow.value = null;
        }
    }
    async function fetchQuestions(taskId) {
        const list = await api.get(`/tasks/${taskId}/questions`);
        questions.value.set(taskId, list);
    }
    async function answerQuestion(taskId, questionId, answer) {
        await api.post(`/tasks/${taskId}/answer`, { questionId, answer });
        // Refresh questions for this task
        await fetchQuestions(taskId);
    }
    function handleEvent(event) {
        const payload = event.payload;
        const type = payload.type;
        // Refresh the relevant workflow to get latest state
        if (currentWorkflow.value?.id === event.workflowId) {
            fetchWorkflow(event.workflowId);
        }
        // For list-level updates
        if (type === EventType.WorkflowCreated ||
            type === EventType.WorkflowCompleted) {
            fetchWorkflows();
        }
        // Refresh questions when agent asks or user answers
        if (type === EventType.AgentQuestion ||
            type === EventType.AgentAnswer) {
            const taskId = payload.taskId;
            if (taskId) {
                fetchQuestions(taskId);
            }
        }
    }
    return {
        workflows,
        currentWorkflow,
        loading,
        workflowList,
        questions,
        fetchWorkflows,
        fetchWorkflow,
        createWorkflow,
        deleteWorkflow,
        fetchQuestions,
        answerQuestion,
        handleEvent,
    };
});
//# sourceMappingURL=workflows.js.map