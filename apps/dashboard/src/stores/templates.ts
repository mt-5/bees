import { defineStore } from "pinia";
import { ref, computed } from "vue";
import type { AgentTemplate } from "@bees/shared";
import { useApi } from "../composables/useApi";

export const useTemplatesStore = defineStore("templates", () => {
  const api = useApi();

  const templates = ref<AgentTemplate[]>([]);
  const loading = ref(false);

  const templateList = computed(() => templates.value);

  async function fetchTemplates() {
    loading.value = true;
    try {
      templates.value = await api.get<AgentTemplate[]>("/templates");
    } finally {
      loading.value = false;
    }
  }

  async function createTemplate(data: Omit<AgentTemplate, "id">) {
    const created = await api.post<AgentTemplate>("/templates", data);
    templates.value.unshift(created);
    return created;
  }

  async function updateTemplate(id: string, data: Partial<Omit<AgentTemplate, "id">>) {
    const updated = await api.put<AgentTemplate>(`/templates/${id}`, data);
    const index = templates.value.findIndex((t) => t.id === id);
    if (index !== -1) {
      templates.value[index] = updated;
    }
    return updated;
  }

  async function deleteTemplate(id: string) {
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
