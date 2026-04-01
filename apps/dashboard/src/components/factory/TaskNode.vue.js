/// <reference types="../../../node_modules/.vue-global-types/vue_3.5_0_0_0.d.ts" />
import { computed } from "vue";
import { Handle, Position } from "@vue-flow/core";
import { TaskStatus } from "@bees/shared";
const props = defineProps();
const borderColor = computed(() => {
    switch (props.data.status) {
        case TaskStatus.Running:
            return "#CBFB00";
        case TaskStatus.WaitingGate:
        case TaskStatus.WaitingAnswer:
        case TaskStatus.Queued:
            return "#f59e0b";
        case TaskStatus.Completed:
            return "#22c55e";
        case TaskStatus.Failed:
            return "#ef4444";
        default:
            return "#3f3f46";
    }
});
const statusLabel = computed(() => props.data.status.replace(/_/g, " "));
const isRunning = computed(() => props.data.status === TaskStatus.Running);
debugger; /* PartiallyEnd: #3632/scriptSetup.vue */
const __VLS_ctx = {};
let __VLS_components;
let __VLS_directives;
/** @type {__VLS_StyleScopedClasses['task-node']} */ ;
// CSS variable injection 
// CSS variable injection end 
__VLS_asFunctionalElement(__VLS_intrinsicElements.div, __VLS_intrinsicElements.div)({
    ...{ class: "task-node" },
    ...{ class: ({ 'task-node--running': __VLS_ctx.isRunning }) },
    ...{ style: ({ borderColor: __VLS_ctx.borderColor }) },
});
const __VLS_0 = {}.Handle;
/** @type {[typeof __VLS_components.Handle, ]} */ ;
// @ts-ignore
const __VLS_1 = __VLS_asFunctionalComponent(__VLS_0, new __VLS_0({
    type: "target",
    position: (__VLS_ctx.Position.Left),
}));
const __VLS_2 = __VLS_1({
    type: "target",
    position: (__VLS_ctx.Position.Left),
}, ...__VLS_functionalComponentArgsRest(__VLS_1));
__VLS_asFunctionalElement(__VLS_intrinsicElements.div, __VLS_intrinsicElements.div)({
    ...{ class: "task-node__name" },
});
(__VLS_ctx.data.label);
__VLS_asFunctionalElement(__VLS_intrinsicElements.div, __VLS_intrinsicElements.div)({
    ...{ class: "task-node__meta" },
});
__VLS_asFunctionalElement(__VLS_intrinsicElements.span, __VLS_intrinsicElements.span)({
    ...{ class: "task-node__badge" },
    ...{ style: ({ background: __VLS_ctx.borderColor }) },
});
(__VLS_ctx.statusLabel);
if (__VLS_ctx.data.agentId) {
    __VLS_asFunctionalElement(__VLS_intrinsicElements.span, __VLS_intrinsicElements.span)({
        ...{ class: "task-node__agent" },
    });
}
const __VLS_4 = {}.Handle;
/** @type {[typeof __VLS_components.Handle, ]} */ ;
// @ts-ignore
const __VLS_5 = __VLS_asFunctionalComponent(__VLS_4, new __VLS_4({
    type: "source",
    position: (__VLS_ctx.Position.Right),
}));
const __VLS_6 = __VLS_5({
    type: "source",
    position: (__VLS_ctx.Position.Right),
}, ...__VLS_functionalComponentArgsRest(__VLS_5));
/** @type {__VLS_StyleScopedClasses['task-node']} */ ;
/** @type {__VLS_StyleScopedClasses['task-node__name']} */ ;
/** @type {__VLS_StyleScopedClasses['task-node__meta']} */ ;
/** @type {__VLS_StyleScopedClasses['task-node__badge']} */ ;
/** @type {__VLS_StyleScopedClasses['task-node__agent']} */ ;
var __VLS_dollars;
const __VLS_self = (await import('vue')).defineComponent({
    setup() {
        return {
            Handle: Handle,
            Position: Position,
            borderColor: borderColor,
            statusLabel: statusLabel,
            isRunning: isRunning,
        };
    },
    __typeProps: {},
});
export default (await import('vue')).defineComponent({
    setup() {
        return {};
    },
    __typeProps: {},
});
; /* PartiallyEnd: #4569/main.vue */
//# sourceMappingURL=TaskNode.vue.js.map