import type { Gate, Event } from "@bees/shared";
export declare const useGatesStore: import("pinia").StoreDefinition<"gates", Pick<{
    pendingGates: import("vue").Ref<{
        id: string;
        taskId: string;
        type: string;
        status: import("@bees/shared").GateStatus;
        payload: Record<string, unknown>;
        resolution: Record<string, unknown> | null;
        resolvedAt: string | null;
    }[], Gate[] | {
        id: string;
        taskId: string;
        type: string;
        status: import("@bees/shared").GateStatus;
        payload: Record<string, unknown>;
        resolution: Record<string, unknown> | null;
        resolvedAt: string | null;
    }[]>;
    loading: import("vue").Ref<boolean, boolean>;
    fetchPendingGates: () => Promise<void>;
    approveGate: (id: string, resolution?: Record<string, unknown>) => Promise<void>;
    rejectGate: (id: string, resolution: Record<string, unknown>) => Promise<void>;
    handleEvent: (event: Event) => void;
}, "loading" | "pendingGates">, Pick<{
    pendingGates: import("vue").Ref<{
        id: string;
        taskId: string;
        type: string;
        status: import("@bees/shared").GateStatus;
        payload: Record<string, unknown>;
        resolution: Record<string, unknown> | null;
        resolvedAt: string | null;
    }[], Gate[] | {
        id: string;
        taskId: string;
        type: string;
        status: import("@bees/shared").GateStatus;
        payload: Record<string, unknown>;
        resolution: Record<string, unknown> | null;
        resolvedAt: string | null;
    }[]>;
    loading: import("vue").Ref<boolean, boolean>;
    fetchPendingGates: () => Promise<void>;
    approveGate: (id: string, resolution?: Record<string, unknown>) => Promise<void>;
    rejectGate: (id: string, resolution: Record<string, unknown>) => Promise<void>;
    handleEvent: (event: Event) => void;
}, never>, Pick<{
    pendingGates: import("vue").Ref<{
        id: string;
        taskId: string;
        type: string;
        status: import("@bees/shared").GateStatus;
        payload: Record<string, unknown>;
        resolution: Record<string, unknown> | null;
        resolvedAt: string | null;
    }[], Gate[] | {
        id: string;
        taskId: string;
        type: string;
        status: import("@bees/shared").GateStatus;
        payload: Record<string, unknown>;
        resolution: Record<string, unknown> | null;
        resolvedAt: string | null;
    }[]>;
    loading: import("vue").Ref<boolean, boolean>;
    fetchPendingGates: () => Promise<void>;
    approveGate: (id: string, resolution?: Record<string, unknown>) => Promise<void>;
    rejectGate: (id: string, resolution: Record<string, unknown>) => Promise<void>;
    handleEvent: (event: Event) => void;
}, "handleEvent" | "fetchPendingGates" | "approveGate" | "rejectGate">>;
//# sourceMappingURL=gates.d.ts.map