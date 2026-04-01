import { defineStore } from "pinia";
import { ref } from "vue";
import { EventType } from "@bees/shared";
import { useApi } from "../composables/useApi";
export const useGatesStore = defineStore("gates", () => {
    const api = useApi();
    const pendingGates = ref([]);
    const loading = ref(false);
    async function fetchPendingGates() {
        loading.value = true;
        try {
            pendingGates.value = await api.get("/gates?status=pending,waiting");
        }
        finally {
            loading.value = false;
        }
    }
    async function approveGate(id, resolution) {
        await api.post(`/gates/${id}/approve`, { resolution: resolution ?? {} });
        pendingGates.value = pendingGates.value.filter((g) => g.id !== id);
    }
    async function rejectGate(id, resolution) {
        await api.post(`/gates/${id}/reject`, { resolution });
        pendingGates.value = pendingGates.value.filter((g) => g.id !== id);
    }
    function handleEvent(event) {
        const payload = event.payload;
        const type = payload.type;
        if (type === EventType.GateWaiting) {
            fetchPendingGates();
        }
        else if (type === EventType.GateApproved || type === EventType.GateRejected) {
            const gateId = payload.gateId;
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
//# sourceMappingURL=gates.js.map