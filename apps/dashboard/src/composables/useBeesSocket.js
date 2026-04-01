import { useWebSocket } from "@vueuse/core";
import { watch } from "vue";
import { EventType } from "@bees/shared";
import { useWorkflowsStore } from "../stores/workflows";
import { useGatesStore } from "../stores/gates";
function buildWsUrl() {
    if (import.meta.env.VITE_WS_URL)
        return import.meta.env.VITE_WS_URL;
    if (typeof window !== "undefined" && window.location.hostname !== "localhost") {
        const proto = window.location.protocol === "https:" ? "wss" : "ws";
        return `${proto}://${window.location.host}/ws`;
    }
    return "ws://localhost:3001/ws";
}
export function useBeesSocket() {
    const url = buildWsUrl();
    const { data, send, status, open, close } = useWebSocket(url, {
        autoReconnect: {
            retries: -1,
            delay: 2000,
            onFailed() {
                console.error("[ws] auto-reconnect exhausted");
            },
        },
        heartbeat: {
            message: JSON.stringify({ type: "ping" }),
            interval: 30_000,
            pongTimeout: 10_000,
        },
        immediate: true,
    });
    watch(data, (raw) => {
        if (!raw)
            return;
        try {
            const msg = JSON.parse(raw);
            dispatch(msg);
        }
        catch (e) {
            console.error("[ws] failed to parse message", e);
        }
    });
    function dispatch(msg) {
        if (msg.type === "connection_ack")
            return;
        if (msg.type === "error") {
            console.error("[ws] server error:", msg.message);
            return;
        }
        if (msg.type === "event_broadcast") {
            const event = msg.event;
            const payload = event.payload;
            const eventType = payload.type;
            const workflows = useWorkflowsStore();
            const gates = useGatesStore();
            switch (eventType) {
                case EventType.WorkflowCreated:
                case EventType.WorkflowCompleted:
                case EventType.WorkflowDecomposed:
                    workflows.handleEvent(event);
                    break;
                case EventType.TaskQueued:
                case EventType.TaskStarted:
                case EventType.TaskProgress:
                case EventType.TaskCompleted:
                case EventType.TaskFailed:
                    workflows.handleEvent(event);
                    break;
                case EventType.GateWaiting:
                    gates.handleEvent(event);
                    workflows.handleEvent(event);
                    break;
                case EventType.GateApproved:
                case EventType.GateRejected:
                    gates.handleEvent(event);
                    workflows.handleEvent(event);
                    break;
                case EventType.AgentLog:
                case EventType.AgentQuestion:
                case EventType.AgentAnswer:
                    workflows.handleEvent(event);
                    break;
                default:
                    console.warn("[ws] unhandled event type:", eventType);
            }
        }
    }
    function subscribe(workflowId) {
        send(JSON.stringify({ type: "subscribe_workflow", workflowId }));
    }
    function unsubscribe() {
        send(JSON.stringify({ type: "unsubscribe_workflow" }));
    }
    return { status, open, close, subscribe, unsubscribe };
}
//# sourceMappingURL=useBeesSocket.js.map