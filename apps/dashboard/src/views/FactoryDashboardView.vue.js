/// <reference types="../../node_modules/.vue-global-types/vue_3.5_0_0_0.d.ts" />
import { onMounted, computed } from "vue";
import { useRouter } from "vue-router";
import { useWorkflowsStore } from "../stores/workflows";
import { WorkflowStatus } from "@bees/shared";
import FactoryView from "../components/factory/FactoryView.vue";
const router = useRouter();
const store = useWorkflowsStore();
onMounted(() => {
    store.fetchWorkflows();
});
const activeWorkflows = computed(() => store.workflowList.filter((w) => w.status === WorkflowStatus.Running ||
    w.status === WorkflowStatus.PausedAtGate));
function goToWorkflow(id) {
    router.push(`/workflows/${id}`);
}
debugger; /* PartiallyEnd: #3632/scriptSetup.vue */
const __VLS_ctx = {};
let __VLS_components;
let __VLS_directives;
/** @type {__VLS_StyleScopedClasses['factory-grid__item']} */ ;
// CSS variable injection 
// CSS variable injection end 
__VLS_asFunctionalElement(__VLS_intrinsicElements.div, __VLS_intrinsicElements.div)({});
__VLS_asFunctionalElement(__VLS_intrinsicElements.h1, __VLS_intrinsicElements.h1)({
    ...{ class: "text-2xl font-bold text-text mb-6" },
});
if (__VLS_ctx.store.loading && __VLS_ctx.store.workflowList.length === 0) {
    __VLS_asFunctionalElement(__VLS_intrinsicElements.div, __VLS_intrinsicElements.div)({
        ...{ class: "text-text-muted text-sm" },
    });
}
else if (__VLS_ctx.activeWorkflows.length === 0) {
    __VLS_asFunctionalElement(__VLS_intrinsicElements.div, __VLS_intrinsicElements.div)({
        ...{ class: "factory-welcome" },
    });
    __VLS_asFunctionalElement(__VLS_intrinsicElements.div, __VLS_intrinsicElements.div)({
        ...{ class: "factory-welcome__icon" },
    });
    __VLS_asFunctionalElement(__VLS_intrinsicElements.svg, __VLS_intrinsicElements.svg)({
        width: "48",
        height: "48",
        viewBox: "0 0 24 24",
        fill: "none",
        stroke: "#CBFB00",
        'stroke-width': "1.5",
        'stroke-linecap': "round",
        'stroke-linejoin': "round",
    });
    __VLS_asFunctionalElement(__VLS_intrinsicElements.circle)({
        cx: "12",
        cy: "12",
        r: "10",
    });
    __VLS_asFunctionalElement(__VLS_intrinsicElements.path)({
        d: "M8 12l2 2 4-4",
    });
    __VLS_asFunctionalElement(__VLS_intrinsicElements.h2, __VLS_intrinsicElements.h2)({
        ...{ class: "text-lg font-semibold text-text mt-4" },
    });
    __VLS_asFunctionalElement(__VLS_intrinsicElements.p, __VLS_intrinsicElements.p)({
        ...{ class: "text-text-muted text-sm mt-1" },
    });
    __VLS_asFunctionalElement(__VLS_intrinsicElements.button, __VLS_intrinsicElements.button)({
        ...{ onClick: (...[$event]) => {
                if (!!(__VLS_ctx.store.loading && __VLS_ctx.store.workflowList.length === 0))
                    return;
                if (!(__VLS_ctx.activeWorkflows.length === 0))
                    return;
                __VLS_ctx.router.push('/workflows');
            } },
        ...{ class: "mt-4 px-4 py-2 text-sm font-medium bg-primary text-background rounded-lg hover:bg-primary-hover transition-colors" },
    });
}
else {
    __VLS_asFunctionalElement(__VLS_intrinsicElements.div, __VLS_intrinsicElements.div)({
        ...{ class: "factory-grid" },
    });
    for (const [workflow] of __VLS_getVForSourceType((__VLS_ctx.activeWorkflows))) {
        __VLS_asFunctionalElement(__VLS_intrinsicElements.div, __VLS_intrinsicElements.div)({
            ...{ onClick: (...[$event]) => {
                    if (!!(__VLS_ctx.store.loading && __VLS_ctx.store.workflowList.length === 0))
                        return;
                    if (!!(__VLS_ctx.activeWorkflows.length === 0))
                        return;
                    __VLS_ctx.goToWorkflow(workflow.id);
                } },
            key: (workflow.id),
            ...{ class: "factory-grid__item" },
        });
        __VLS_asFunctionalElement(__VLS_intrinsicElements.div, __VLS_intrinsicElements.div)({
            ...{ class: "factory-grid__header" },
        });
        __VLS_asFunctionalElement(__VLS_intrinsicElements.span, __VLS_intrinsicElements.span)({
            ...{ class: "factory-grid__name" },
        });
        (workflow.name);
        __VLS_asFunctionalElement(__VLS_intrinsicElements.span, __VLS_intrinsicElements.span)({
            ...{ class: "factory-grid__status" },
            ...{ class: ({
                    'factory-grid__status--running': workflow.status === __VLS_ctx.WorkflowStatus.Running,
                    'factory-grid__status--paused': workflow.status === __VLS_ctx.WorkflowStatus.PausedAtGate,
                }) },
        });
        (workflow.status.replace('_', ' '));
        /** @type {[typeof FactoryView, ]} */ ;
        // @ts-ignore
        const __VLS_0 = __VLS_asFunctionalComponent(FactoryView, new FactoryView({
            tasks: (workflow.tasks ?? []),
            compact: (true),
        }));
        const __VLS_1 = __VLS_0({
            tasks: (workflow.tasks ?? []),
            compact: (true),
        }, ...__VLS_functionalComponentArgsRest(__VLS_0));
    }
}
/** @type {__VLS_StyleScopedClasses['text-2xl']} */ ;
/** @type {__VLS_StyleScopedClasses['font-bold']} */ ;
/** @type {__VLS_StyleScopedClasses['text-text']} */ ;
/** @type {__VLS_StyleScopedClasses['mb-6']} */ ;
/** @type {__VLS_StyleScopedClasses['text-text-muted']} */ ;
/** @type {__VLS_StyleScopedClasses['text-sm']} */ ;
/** @type {__VLS_StyleScopedClasses['factory-welcome']} */ ;
/** @type {__VLS_StyleScopedClasses['factory-welcome__icon']} */ ;
/** @type {__VLS_StyleScopedClasses['text-lg']} */ ;
/** @type {__VLS_StyleScopedClasses['font-semibold']} */ ;
/** @type {__VLS_StyleScopedClasses['text-text']} */ ;
/** @type {__VLS_StyleScopedClasses['mt-4']} */ ;
/** @type {__VLS_StyleScopedClasses['text-text-muted']} */ ;
/** @type {__VLS_StyleScopedClasses['text-sm']} */ ;
/** @type {__VLS_StyleScopedClasses['mt-1']} */ ;
/** @type {__VLS_StyleScopedClasses['mt-4']} */ ;
/** @type {__VLS_StyleScopedClasses['px-4']} */ ;
/** @type {__VLS_StyleScopedClasses['py-2']} */ ;
/** @type {__VLS_StyleScopedClasses['text-sm']} */ ;
/** @type {__VLS_StyleScopedClasses['font-medium']} */ ;
/** @type {__VLS_StyleScopedClasses['bg-primary']} */ ;
/** @type {__VLS_StyleScopedClasses['text-background']} */ ;
/** @type {__VLS_StyleScopedClasses['rounded-lg']} */ ;
/** @type {__VLS_StyleScopedClasses['hover:bg-primary-hover']} */ ;
/** @type {__VLS_StyleScopedClasses['transition-colors']} */ ;
/** @type {__VLS_StyleScopedClasses['factory-grid']} */ ;
/** @type {__VLS_StyleScopedClasses['factory-grid__item']} */ ;
/** @type {__VLS_StyleScopedClasses['factory-grid__header']} */ ;
/** @type {__VLS_StyleScopedClasses['factory-grid__name']} */ ;
/** @type {__VLS_StyleScopedClasses['factory-grid__status']} */ ;
var __VLS_dollars;
const __VLS_self = (await import('vue')).defineComponent({
    setup() {
        return {
            WorkflowStatus: WorkflowStatus,
            FactoryView: FactoryView,
            router: router,
            store: store,
            activeWorkflows: activeWorkflows,
            goToWorkflow: goToWorkflow,
        };
    },
});
export default (await import('vue')).defineComponent({
    setup() {
        return {};
    },
});
; /* PartiallyEnd: #4569/main.vue */
//# sourceMappingURL=FactoryDashboardView.vue.js.map