import { defineStore } from "pinia";
import { ref, computed } from "vue";
import { useApi } from "../composables/useApi";
export const useTemplatesStore = defineStore("templates", () => {
    const api = useApi();
    const templates = ref([]);
    const loading = ref(false);
    const templateList = computed(() => templates.value);
    async function fetchTemplates() {
        loading.value = true;
        try {
            templates.value = await api.get("/templates");
        }
        finally {
            loading.value = false;
        }
    }
    async function createTemplate(data) {
        const created = await api.post("/templates", data);
        templates.value.unshift(created);
        return created;
    }
    async function updateTemplate(id, data) {
        const updated = await api.put(`/templates/${id}`, data);
        const index = templates.value.findIndex((t) => t.id === id);
        if (index !== -1) {
            templates.value[index] = updated;
        }
        return updated;
    }
    async function deleteTemplate(id) {
        await api.del(`/templates/${id}`);
        templates.value = templates.value.filter((t) => t.id !== id);
    }
    return {
        templates,
        loading,
        templateList,
        fetchTemplates,
        createTemplate,
        updateTemplate,
        deleteTemplate,
    };
});
//# sourceMappingURL=templates.js.map