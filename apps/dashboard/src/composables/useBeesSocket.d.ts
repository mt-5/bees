export declare function useBeesSocket(): {
    status: import("vue").ShallowRef<import("@vueuse/core").WebSocketStatus>;
    open: import("@vueuse/core").Fn;
    close: (code?: number, reason?: string) => void;
    subscribe: (workflowId: string) => void;
    unsubscribe: () => void;
};
//# sourceMappingURL=useBeesSocket.d.ts.map