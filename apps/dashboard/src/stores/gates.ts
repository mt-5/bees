import { defineStore } from "pinia";
import { ref } from "vue";
import type { Gate, Event } from "@bees/shared";
import { EventType } from "@bees/shared";
import { useApi } from "../composables/useApi";

export const useGatesStore = defineStore("gates", () => {
  const api = useApi();

  const pendingGates = ref<Gate[]>([]);
  const loading = ref(false);

  async function fetchPendingGates() {
    loading.value = true;
    try {
      pendingGates.value = await api.get<Gate[]>("/gates?status=pending,waiting");
    } finally {
      loading.value = false;
    }
  }

  async function approveGate(id: string, resolution?: Record<string, unknown>) {
    await api.post(`/gates/${id}/approve`, { resolution: resolution ?? {} });
    pendingGates.value = pendingGates.value.filter((g) => g.id !== id);
  }

  async function rejectGate(id: string, resolution: Record<string, unknown>) {
    await api.post(`/gates/${id}/reject`, { resolution });
    pendingGates.value = pendingGates.value.filter((g) => g.id !== id);
  }

  function handleEvent(event: Event) {
    const payload = event.payload as Record<string, unknown>;
    const type = payload.type as string;

    if (type === EventType.GateWaiting) {
      fetchPendingGates();
    } else if (type === EventType.GateApproved || type === EventType.GateRejected) {
      const gateId = payload.gateId as string;
      pendingGates.value = pendingGates.value.filter((g) => g.id !== gateId);
    }
  }

  return {
    pendingGates,
    loading,
    fetchPendingGates,
    approveGate,
    rejectGate,
    handleEvent,
  };
});
