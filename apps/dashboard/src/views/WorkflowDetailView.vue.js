/// <reference types="../../node_modules/.vue-global-types/vue_3.5_0_0_0.d.ts" />
import { onMounted, onUnmounted, computed } from "vue";
import { useRoute, useRouter } from "vue-router";
import { useWorkflowsStore } from "../stores/workflows";
import { useBeesSocket } from "../composables/useBeesSocket";
import { WorkflowStatus, TaskStatus, TaskMode, GateStatus } from "@bees/shared";
import AgentCard from "../components/agents/AgentCard.vue";
import AgentQuestionPanel from "../components/agents/AgentQuestionPanel.vue";
import GatePanel from "../components/gates/GatePanel.vue";
import FactoryView from "../components/factory/FactoryView.vue";
const route = useRoute();
const router = useRouter();
const store = useWorkflowsStore();
const { subscribe, unsubscribe } = useBeesSocket();
const workflowId = computed(() => route.params.id);
onMounted(() => {
    store.fetchWorkflow(workflowId.value);
    subscribe(workflowId.value);
});
onUnmounted(() => {
    unsubscribe();
});
const workflow = computed(() => store.currentWorkflow);
const pendingGates = computed(() => (workflow.value?.gates ?? []).filter((g) => g.status === GateStatus.Pending || g.status === GateStatus.Waiting));
function taskHasQuestions(taskId) {
    const qs = store.questions.get(taskId);
    return qs !== undefined && qs.length > 0;
}
function shouldShowQuestionPanel(task) {
    return (task.mode === TaskMode.Guided &&
        (task.status === TaskStatus.WaitingAnswer || taskHasQuestions(task.id)));
}
function statusColor(status) {
    switch (status) {
        case WorkflowStatus.Running:
            return "text-primary bg-primary/10 border-primary/30";
        case WorkflowStatus.PausedAtGate:
            return "text-warning bg-warning/10 border-warning/30";
        case WorkflowStatus.Completed:
            return "text-success bg-success/10 border-success/30";
        case WorkflowStatus.Failed:
            return "text-error bg-error/10 border-error/30";
        default:
            return "text-text-muted bg-surface-hover border-border";
    }
}
function taskStatusColor(status) {
    switch (status) {
        case TaskStatus.Running:
            return "bg-primary";
        case TaskStatus.WaitingGate:
        case TaskStatus.WaitingAnswer:
            return "bg-warning";
        case TaskStatus.Completed:
            return "bg-success";
        case TaskStatus.Failed:
            return "bg-error";
        default:
            return "bg-text-muted";
    }
}
async function handleDelete() {
    if (!workflow.value)
        return;
    if (!confirm("Are you sure you want to delete this workflow?"))
        return;
    await store.deleteWorkflow(workflow.value.id);
    router.push("/workflows");
}
debugger; /* PartiallyEnd: #3632/scriptSetup.vue */
const __VLS_ctx = {};
let __VLS_components;
let __VLS_directives;
__VLS_asFunctionalElement(__VLS_intrinsicElements.div, __VLS_intrinsicElements.div)({});
__VLS_asFunctionalElement(__VLS_intrinsicElements.button, __VLS_intrinsicElements.button)({
    ...{ onClick: (...[$event]) => {
            __VLS_ctx.router.push('/workflows');
        } },
    ...{ class: "text-sm text-text-muted hover:text-text transition-colors mb-6 flex items-center gap-1" },
});
if (__VLS_ctx.store.loading && !__VLS_ctx.workflow) {
    __VLS_asFunctionalElement(__VLS_intrinsicElements.div, __VLS_intrinsicElements.div)({
        ...{ class: "text-text-muted text-sm" },
    });
}
else if (__VLS_ctx.workflow) {
    __VLS_asFunctionalElement(__VLS_intrinsicElements.div, __VLS_intrinsicElements.div)({
        ...{ class: "flex items-start justify-between mb-8" },
    });
    __VLS_asFunctionalElement(__VLS_intrinsicElements.div, __VLS_intrinsicElements.div)({});
    __VLS_asFunctionalElement(__VLS_intrinsicElements.div, __VLS_intrinsicElements.div)({
        ...{ class: "flex items-center gap-3 mb-1" },
    });
    __VLS_asFunctionalElement(__VLS_intrinsicElements.h1, __VLS_intrinsicElements.h1)({
        ...{ class: "text-2xl font-bold text-text" },
    });
    (__VLS_ctx.workflow.name);
    __VLS_asFunctionalElement(__VLS_intrinsicElements.span, __VLS_intrinsicElements.span)({
        ...{ class: "text-xs font-medium px-2 py-0.5 rounded-full border" },
        ...{ class: (__VLS_ctx.statusColor(__VLS_ctx.workflow.status)) },
    });
    (__VLS_ctx.workflow.status.replace('_', ' '));
    __VLS_asFunctionalElement(__VLS_intrinsicElements.div, __VLS_intrinsicElements.div)({
        ...{ class: "flex items-center gap-4 text-sm text-text-muted" },
    });
    __VLS_asFunctionalElement(__VLS_intrinsicElements.span, __VLS_intrinsicElements.span)({});
    (__VLS_ctx.workflow.sourceType);
    __VLS_asFunctionalElement(__VLS_intrinsicElements.span, __VLS_intrinsicElements.span)({});
    (__VLS_ctx.workflow.tokensUsed.toLocaleString());
    __VLS_asFunctionalElement(__VLS_intrinsicElements.span, __VLS_intrinsicElements.span)({});
    (new Date(__VLS_ctx.workflow.createdAt).toLocaleString());
    __VLS_asFunctionalElement(__VLS_intrinsicElements.button, __VLS_intrinsicElements.button)({
        ...{ onClick: (__VLS_ctx.handleDelete) },
        ...{ class: "px-3 py-1.5 text-sm text-error border border-error/30 rounded-lg hover:bg-error/10 transition-colors" },
    });
    if (__VLS_ctx.workflow.tasks.length > 0) {
        __VLS_asFunctionalElement(__VLS_intrinsicElements.div, __VLS_intrinsicElements.div)({
            ...{ class: "mb-8" },
        });
        /** @type {[typeof FactoryView, ]} */ ;
        // @ts-ignore
        const __VLS_0 = __VLS_asFunctionalComponent(FactoryView, new FactoryView({
            tasks: (__VLS_ctx.workflow.tasks),
            workflowName: (__VLS_ctx.workflow.name),
        }));
        const __VLS_1 = __VLS_0({
            tasks: (__VLS_ctx.workflow.tasks),
            workflowName: (__VLS_ctx.workflow.name),
        }, ...__VLS_functionalComponentArgsRest(__VLS_0));
    }
    if (__VLS_ctx.pendingGates.length > 0) {
        __VLS_asFunctionalElement(__VLS_intrinsicElements.div, __VLS_intrinsicElements.div)({
            ...{ class: "mb-8" },
        });
        __VLS_asFunctionalElement(__VLS_intrinsicElements.h2, __VLS_intrinsicElements.h2)({
            ...{ class: "text-lg font-semibold text-text mb-4" },
        });
        __VLS_asFunctionalElement(__VLS_intrinsicElements.div, __VLS_intrinsicElements.div)({
            ...{ class: "space-y-3" },
        });
        for (const [gate] of __VLS_getVForSourceType((__VLS_ctx.pendingGates))) {
            /** @type {[typeof GatePanel, ]} */ ;
            // @ts-ignore
            const __VLS_3 = __VLS_asFunctionalComponent(GatePanel, new GatePanel({
                key: (gate.id),
                gate: (gate),
            }));
            const __VLS_4 = __VLS_3({
                key: (gate.id),
                gate: (gate),
            }, ...__VLS_functionalComponentArgsRest(__VLS_3));
        }
    }
    __VLS_asFunctionalElement(__VLS_intrinsicElements.div, __VLS_intrinsicElements.div)({});
    __VLS_asFunctionalElement(__VLS_intrinsicElements.h2, __VLS_intrinsicElements.h2)({
        ...{ class: "text-lg font-semibold text-text mb-4" },
    });
    __VLS_asFunctionalElement(__VLS_intrinsicElements.span, __VLS_intrinsicElements.span)({
        ...{ class: "text-text-muted font-normal text-sm ml-2" },
    });
    (__VLS_ctx.workflow.tasks.length);
    if (__VLS_ctx.workflow.tasks.length === 0) {
        __VLS_asFunctionalElement(__VLS_intrinsicElements.div, __VLS_intrinsicElements.div)({
            ...{ class: "text-text-muted text-sm" },
        });
    }
    __VLS_asFunctionalElement(__VLS_intrinsicElements.div, __VLS_intrinsicElements.div)({
        ...{ class: "space-y-3" },
    });
    for (const [task] of __VLS_getVForSourceType((__VLS_ctx.workflow.tasks))) {
        __VLS_asFunctionalElement(__VLS_intrinsicElements.div, __VLS_intrinsicElements.div)({
            key: (task.id),
            ...{ class: "border border-border rounded-xl bg-surface p-5" },
        });
        __VLS_asFunctionalElement(__VLS_intrinsicElements.div, __VLS_intrinsicElements.div)({
            ...{ class: "flex items-center gap-3 mb-3" },
        });
        __VLS_asFunctionalElement(__VLS_intrinsicElements.div)({
            ...{ class: "w-2 h-2 rounded-full shrink-0" },
            ...{ class: (__VLS_ctx.taskStatusColor(task.status)) },
        });
        __VLS_asFunctionalElement(__VLS_intrinsicElements.h3, __VLS_intrinsicElements.h3)({
            ...{ class: "font-medium text-text" },
        });
        (task.name);
        __VLS_asFunctionalElement(__VLS_intrinsicElements.span, __VLS_intrinsicElements.span)({
            ...{ class: "text-xs text-text-muted px-2 py-0.5 bg-surface-hover rounded" },
        });
        (task.status.replace('_', ' '));
        if (task.mode) {
            __VLS_asFunctionalElement(__VLS_intrinsicElements.span, __VLS_intrinsicElements.span)({
                ...{ class: "text-xs text-text-muted px-2 py-0.5 bg-surface-hover rounded" },
            });
            (task.mode.replace('_', ' '));
        }
        if (task.agentId) {
            /** @type {[typeof AgentCard, ]} */ ;
            // @ts-ignore
            const __VLS_6 = __VLS_asFunctionalComponent(AgentCard, new AgentCard({
                task: (task),
                agent: (__VLS_ctx.workflow.agents.find((a) => a.id === task.agentId) ?? null),
                gates: (__VLS_ctx.workflow.gates.filter((g) => g.taskId === task.id)),
                workflowId: (__VLS_ctx.workflow.id),
            }));
            const __VLS_7 = __VLS_6({
                task: (task),
                agent: (__VLS_ctx.workflow.agents.find((a) => a.id === task.agentId) ?? null),
                gates: (__VLS_ctx.workflow.gates.filter((g) => g.taskId === task.id)),
                workflowId: (__VLS_ctx.workflow.id),
            }, ...__VLS_functionalComponentArgsRest(__VLS_6));
        }
        else {
            __VLS_asFunctionalElement(__VLS_intrinsicElements.div, __VLS_intrinsicElements.div)({
                ...{ class: "text-xs text-text-muted" },
            });
        }
        if (__VLS_ctx.shouldShowQuestionPanel(task)) {
            /** @type {[typeof AgentQuestionPanel, ]} */ ;
            // @ts-ignore
            const __VLS_9 = __VLS_asFunctionalComponent(AgentQuestionPanel, new AgentQuestionPanel({
                taskId: (task.id),
                workflowId: (__VLS_ctx.workflow.id),
            }));
            const __VLS_10 = __VLS_9({
                taskId: (task.id),
                workflowId: (__VLS_ctx.workflow.id),
            }, ...__VLS_functionalComponentArgsRest(__VLS_9));
        }
    }
}
else {
    __VLS_asFunctionalElement(__VLS_intrinsicElements.div, __VLS_intrinsicElements.div)({
        ...{ class: "text-text-muted text-sm" },
    });
}
/** @type {__VLS_StyleScopedClasses['text-sm']} */ ;
/** @type {__VLS_StyleScopedClasses['text-text-muted']} */ ;
/** @type {__VLS_StyleScopedClasses['hover:text-text']} */ ;
/** @type {__VLS_StyleScopedClasses['transition-colors']} */ ;
/** @type {__VLS_StyleScopedClasses['mb-6']} */ ;
/** @type {__VLS_StyleScopedClasses['flex']} */ ;
/** @type {__VLS_StyleScopedClasses['items-center']} */ ;
/** @type {__VLS_StyleScopedClasses['gap-1']} */ ;
/** @type {__VLS_StyleScopedClasses['text-text-muted']} */ ;
/** @type {__VLS_StyleScopedClasses['text-sm']} */ ;
/** @type {__VLS_StyleScopedClasses['flex']} */ ;
/** @type {__VLS_StyleScopedClasses['items-start']} */ ;
/** @type {__VLS_StyleScopedClasses['justify-between']} */ ;
/** @type {__VLS_StyleScopedClasses['mb-8']} */ ;
/** @type {__VLS_StyleScopedClasses['flex']} */ ;
/** @type {__VLS_StyleScopedClasses['items-center']} */ ;
/** @type {__VLS_StyleScopedClasses['gap-3']} */ ;
/** @type {__VLS_StyleScopedClasses['mb-1']} */ ;
/** @type {__VLS_StyleScopedClasses['text-2xl']} */ ;
/** @type {__VLS_StyleScopedClasses['font-bold']} */ ;
/** @type {__VLS_StyleScopedClasses['text-text']} */ ;
/** @type {__VLS_StyleScopedClasses['text-xs']} */ ;
/** @type {__VLS_StyleScopedClasses['font-medium']} */ ;
/** @type {__VLS_StyleScopedClasses['px-2']} */ ;
/** @type {__VLS_StyleScopedClasses['py-0.5']} */ ;
/** @type {__VLS_StyleScopedClasses['rounded-full']} */ ;
/** @type {__VLS_StyleScopedClasses['border']} */ ;
/** @type {__VLS_StyleScopedClasses['flex']} */ ;
/** @type {__VLS_StyleScopedClasses['items-center']} */ ;
/** @type {__VLS_StyleScopedClasses['gap-4']} */ ;
/** @type {__VLS_StyleScopedClasses['text-sm']} */ ;
/** @type {__VLS_StyleScopedClasses['text-text-muted']} */ ;
/** @type {__VLS_StyleScopedClasses['px-3']} */ ;
/** @type {__VLS_StyleScopedClasses['py-1.5']} */ ;
/** @type {__VLS_StyleScopedClasses['text-sm']} */ ;
/** @type {__VLS_StyleScopedClasses['text-error']} */ ;
/** @type {__VLS_StyleScopedClasses['border']} */ ;
/** @type {__VLS_StyleScopedClasses['border-error/30']} */ ;
/** @type {__VLS_StyleScopedClasses['rounded-lg']} */ ;
/** @type {__VLS_StyleScopedClasses['hover:bg-error/10']} */ ;
/** @type {__VLS_StyleScopedClasses['transition-colors']} */ ;
/** @type {__VLS_StyleScopedClasses['mb-8']} */ ;
/** @type {__VLS_StyleScopedClasses['mb-8']} */ ;
/** @type {__VLS_StyleScopedClasses['text-lg']} */ ;
/** @type {__VLS_StyleScopedClasses['font-semibold']} */ ;
/** @type {__VLS_StyleScopedClasses['text-text']} */ ;
/** @type {__VLS_StyleScopedClasses['mb-4']} */ ;
/** @type {__VLS_StyleScopedClasses['space-y-3']} */ ;
/** @type {__VLS_StyleScopedClasses['text-lg']} */ ;
/** @type {__VLS_StyleScopedClasses['font-semibold']} */ ;
/** @type {__VLS_StyleScopedClasses['text-text']} */ ;
/** @type {__VLS_StyleScopedClasses['mb-4']} */ ;
/** @type {__VLS_StyleScopedClasses['text-text-muted']} */ ;
/** @type {__VLS_StyleScopedClasses['font-normal']} */ ;
/** @type {__VLS_StyleScopedClasses['text-sm']} */ ;
/** @type {__VLS_StyleScopedClasses['ml-2']} */ ;
/** @type {__VLS_StyleScopedClasses['text-text-muted']} */ ;
/** @type {__VLS_StyleScopedClasses['text-sm']} */ ;
/** @type {__VLS_StyleScopedClasses['space-y-3']} */ ;
/** @type {__VLS_StyleScopedClasses['border']} */ ;
/** @type {__VLS_StyleScopedClasses['border-border']} */ ;
/** @type {__VLS_StyleScopedClasses['rounded-xl']} */ ;
/** @type {__VLS_StyleScopedClasses['bg-surface']} */ ;
/** @type {__VLS_StyleScopedClasses['p-5']} */ ;
/** @type {__VLS_StyleScopedClasses['flex']} */ ;
/** @type {__VLS_StyleScopedClasses['items-center']} */ ;
/** @type {__VLS_StyleScopedClasses['gap-3']} */ ;
/** @type {__VLS_StyleScopedClasses['mb-3']} */ ;
/** @type {__VLS_StyleScopedClasses['w-2']} */ ;
/** @type {__VLS_StyleScopedClasses['h-2']} */ ;
/** @type {__VLS_StyleScopedClasses['rounded-full']} */ ;
/** @type {__VLS_StyleScopedClasses['shrink-0']} */ ;
/** @type {__VLS_StyleScopedClasses['font-medium']} */ ;
/** @type {__VLS_StyleScopedClasses['text-text']} */ ;
/** @type {__VLS_StyleScopedClasses['text-xs']} */ ;
/** @type {__VLS_StyleScopedClasses['text-text-muted']} */ ;
/** @type {__VLS_StyleScopedClasses['px-2']} */ ;
/** @type {__VLS_StyleScopedClasses['py-0.5']} */ ;
/** @type {__VLS_StyleScopedClasses['bg-surface-hover']} */ ;
/** @type {__VLS_StyleScopedClasses['rounded']} */ ;
/** @type {__VLS_StyleScopedClasses['text-xs']} */ ;
/** @type {__VLS_StyleScopedClasses['text-text-muted']} */ ;
/** @type {__VLS_StyleScopedClasses['px-2']} */ ;
/** @type {__VLS_StyleScopedClasses['py-0.5']} */ ;
/** @type {__VLS_StyleScopedClasses['bg-surface-hover']} */ ;
/** @type {__VLS_StyleScopedClasses['rounded']} */ ;
/** @type {__VLS_StyleScopedClasses['text-xs']} */ ;
/** @type {__VLS_StyleScopedClasses['text-text-muted']} */ ;
/** @type {__VLS_StyleScopedClasses['text-text-muted']} */ ;
/** @type {__VLS_StyleScopedClasses['text-sm']} */ ;
var __VLS_dollars;
const __VLS_self = (await import('vue')).defineComponent({
    setup() {
        return {
            AgentCard: AgentCard,
            AgentQuestionPanel: AgentQuestionPanel,
            GatePanel: GatePanel,
            FactoryView: FactoryView,
            router: router,
            store: store,
            workflow: workflow,
            pendingGates: pendingGates,
            shouldShowQuestionPanel: shouldShowQuestionPanel,
            statusColor: statusColor,
            taskStatusColor: taskStatusColor,
            handleDelete: handleDelete,
        };
    },
});
export default (await import('vue')).defineComponent({
    setup() {
        return {};
    },
});
; /* PartiallyEnd: #4569/main.vue */
//# sourceMappingURL=WorkflowDetailView.vue.js.map