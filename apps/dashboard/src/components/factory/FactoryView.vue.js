/// <reference types="../../../node_modules/.vue-global-types/vue_3.5_0_0_0.d.ts" />
import { computed } from "vue";
import { VueFlow } from "@vue-flow/core";
import { MiniMap } from "@vue-flow/minimap";
import { Controls } from "@vue-flow/controls";
import { TaskStatus } from "@bees/shared";
import { buildDagLayout } from "../../lib/dag-layout";
import TaskNode from "./TaskNode.vue";
import StartNode from "./StartNode.vue";
import EndNode from "./EndNode.vue";
import BeeMarker from "./BeeMarker.vue";
import "@vue-flow/core/dist/style.css";
import "@vue-flow/core/dist/theme-default.css";
import "@vue-flow/minimap/dist/style.css";
import "@vue-flow/controls/dist/style.css";
const props = withDefaults(defineProps(), {
    workflowName: "",
    compact: false,
});
const { nodes, edges } = computed(() => buildDagLayout(props.tasks)).value;
const dagNodes = computed(() => buildDagLayout(props.tasks).nodes);
const dagEdges = computed(() => buildDagLayout(props.tasks).edges);
const flowHeight = computed(() => (props.compact ? "300px" : "400px"));
// Bee markers for running tasks
const beePositions = computed(() => {
    return props.tasks
        .filter((t) => t.status === TaskStatus.Running)
        .map((t) => {
        const node = dagNodes.value.find((n) => n.id === t.id);
        if (!node)
            return null;
        return {
            id: t.id,
            x: node.position.x + 90,
            y: node.position.y + 36,
        };
    })
        .filter(Boolean);
});
debugger; /* PartiallyEnd: #3632/scriptSetup.vue */
const __VLS_withDefaultsArg = (function (t) { return t; })({
    workflowName: "",
    compact: false,
});
const __VLS_ctx = {};
let __VLS_components;
let __VLS_directives;
// CSS variable injection 
// CSS variable injection end 
__VLS_asFunctionalElement(__VLS_intrinsicElements.div, __VLS_intrinsicElements.div)({
    ...{ class: "factory-view" },
});
if (__VLS_ctx.workflowName && !__VLS_ctx.compact) {
    __VLS_asFunctionalElement(__VLS_intrinsicElements.div, __VLS_intrinsicElements.div)({
        ...{ class: "factory-view__title" },
    });
    (__VLS_ctx.workflowName);
}
__VLS_asFunctionalElement(__VLS_intrinsicElements.div, __VLS_intrinsicElements.div)({
    ...{ class: "factory-view__canvas" },
    ...{ style: ({ height: __VLS_ctx.flowHeight }) },
});
const __VLS_0 = {}.VueFlow;
/** @type {[typeof __VLS_components.VueFlow, typeof __VLS_components.VueFlow, ]} */ ;
// @ts-ignore
const __VLS_1 = __VLS_asFunctionalComponent(__VLS_0, new __VLS_0({
    nodes: (__VLS_ctx.dagNodes),
    edges: (__VLS_ctx.dagEdges),
    defaultViewport: ({ zoom: 0.85, x: 40, y: 20 }),
    minZoom: (0.3),
    maxZoom: (2),
    fitViewOnInit: true,
    nodesDraggable: (false),
    nodesConnectable: (false),
    elementsSelectable: (!__VLS_ctx.compact),
}));
const __VLS_2 = __VLS_1({
    nodes: (__VLS_ctx.dagNodes),
    edges: (__VLS_ctx.dagEdges),
    defaultViewport: ({ zoom: 0.85, x: 40, y: 20 }),
    minZoom: (0.3),
    maxZoom: (2),
    fitViewOnInit: true,
    nodesDraggable: (false),
    nodesConnectable: (false),
    elementsSelectable: (!__VLS_ctx.compact),
}, ...__VLS_functionalComponentArgsRest(__VLS_1));
__VLS_3.slots.default;
{
    const { 'node-task-node': __VLS_thisSlot } = __VLS_3.slots;
    const [nodeProps] = __VLS_getSlotParams(__VLS_thisSlot);
    /** @type {[typeof TaskNode, ]} */ ;
    // @ts-ignore
    const __VLS_4 = __VLS_asFunctionalComponent(TaskNode, new TaskNode({
        ...(nodeProps),
    }));
    const __VLS_5 = __VLS_4({
        ...(nodeProps),
    }, ...__VLS_functionalComponentArgsRest(__VLS_4));
}
{
    const { 'node-start-node': __VLS_thisSlot } = __VLS_3.slots;
    const [nodeProps] = __VLS_getSlotParams(__VLS_thisSlot);
    /** @type {[typeof StartNode, ]} */ ;
    // @ts-ignore
    const __VLS_7 = __VLS_asFunctionalComponent(StartNode, new StartNode({
        ...(nodeProps),
    }));
    const __VLS_8 = __VLS_7({
        ...(nodeProps),
    }, ...__VLS_functionalComponentArgsRest(__VLS_7));
}
{
    const { 'node-end-node': __VLS_thisSlot } = __VLS_3.slots;
    const [nodeProps] = __VLS_getSlotParams(__VLS_thisSlot);
    /** @type {[typeof EndNode, ]} */ ;
    // @ts-ignore
    const __VLS_10 = __VLS_asFunctionalComponent(EndNode, new EndNode({
        ...(nodeProps),
    }));
    const __VLS_11 = __VLS_10({
        ...(nodeProps),
    }, ...__VLS_functionalComponentArgsRest(__VLS_10));
}
if (!__VLS_ctx.compact) {
    const __VLS_13 = {}.MiniMap;
    /** @type {[typeof __VLS_components.MiniMap, ]} */ ;
    // @ts-ignore
    const __VLS_14 = __VLS_asFunctionalComponent(__VLS_13, new __VLS_13({
        nodeColor: "#3f3f46",
        maskColor: "rgba(0,0,0,0.7)",
    }));
    const __VLS_15 = __VLS_14({
        nodeColor: "#3f3f46",
        maskColor: "rgba(0,0,0,0.7)",
    }, ...__VLS_functionalComponentArgsRest(__VLS_14));
}
if (!__VLS_ctx.compact) {
    const __VLS_17 = {}.Controls;
    /** @type {[typeof __VLS_components.Controls, ]} */ ;
    // @ts-ignore
    const __VLS_18 = __VLS_asFunctionalComponent(__VLS_17, new __VLS_17({}));
    const __VLS_19 = __VLS_18({}, ...__VLS_functionalComponentArgsRest(__VLS_18));
}
for (const [bee] of __VLS_getVForSourceType((__VLS_ctx.beePositions))) {
    /** @type {[typeof BeeMarker, ]} */ ;
    // @ts-ignore
    const __VLS_21 = __VLS_asFunctionalComponent(BeeMarker, new BeeMarker({
        x: (bee.x),
        y: (bee.y),
    }));
    const __VLS_22 = __VLS_21({
        x: (bee.x),
        y: (bee.y),
    }, ...__VLS_functionalComponentArgsRest(__VLS_21));
}
var __VLS_3;
/** @type {__VLS_StyleScopedClasses['factory-view']} */ ;
/** @type {__VLS_StyleScopedClasses['factory-view__title']} */ ;
/** @type {__VLS_StyleScopedClasses['factory-view__canvas']} */ ;
var __VLS_dollars;
const __VLS_self = (await import('vue')).defineComponent({
    setup() {
        return {
            VueFlow: VueFlow,
            MiniMap: MiniMap,
            Controls: Controls,
            TaskNode: TaskNode,
            StartNode: StartNode,
            EndNode: EndNode,
            BeeMarker: BeeMarker,
            dagNodes: dagNodes,
            dagEdges: dagEdges,
            flowHeight: flowHeight,
            beePositions: beePositions,
        };
    },
    __typeProps: {},
    props: {},
});
export default (await import('vue')).defineComponent({
    setup() {
        return {};
    },
    __typeProps: {},
    props: {},
});
; /* PartiallyEnd: #4569/main.vue */
//# sourceMappingURL=FactoryView.vue.js.map