import { TaskStatus } from "@bees/shared";
import { MarkerType } from "@vue-flow/core";
const H_SPACING = 200;
const V_SPACING = 120;
const NODE_WIDTH = 180;
const NODE_HEIGHT = 80;
function computeColumns(tasks) {
    const taskMap = new Map(tasks.map((t) => [t.id, t]));
    const columns = new Map();
    function getColumn(taskId) {
        if (columns.has(taskId))
            return columns.get(taskId);
        const task = taskMap.get(taskId);
        if (!task || task.dependsOn.length === 0) {
            columns.set(taskId, 0);
            return 0;
        }
        const maxParent = Math.max(...task.dependsOn
            .filter((id) => taskMap.has(id))
            .map((id) => getColumn(id)));
        const col = maxParent + 1;
        columns.set(taskId, col);
        return col;
    }
    for (const task of tasks) {
        getColumn(task.id);
    }
    return columns;
}
function isActiveTask(status) {
    return status === TaskStatus.Running || status === TaskStatus.WaitingGate || status === TaskStatus.WaitingAnswer;
}
export function buildDagLayout(tasks) {
    if (tasks.length === 0) {
        return { nodes: [], edges: [] };
    }
    const columns = computeColumns(tasks);
    const maxCol = Math.max(...columns.values(), 0);
    // Group tasks by column
    const byColumn = new Map();
    for (const task of tasks) {
        const col = columns.get(task.id) ?? 0;
        if (!byColumn.has(col))
            byColumn.set(col, []);
        byColumn.get(col).push(task);
    }
    // Sort tasks within each column by order
    for (const group of byColumn.values()) {
        group.sort((a, b) => a.order - b.order);
    }
    // Compute vertical center for alignment
    const maxRowCount = Math.max(...[...byColumn.values()].map((g) => g.length));
    const totalHeight = maxRowCount * V_SPACING;
    // Start node
    const startX = 0;
    const startY = totalHeight / 2;
    const nodes = [
        {
            id: "__start",
            type: "start-node",
            position: { x: startX, y: startY - 20 },
            data: {},
        },
    ];
    // Task nodes
    for (const task of tasks) {
        const col = columns.get(task.id) ?? 0;
        const group = byColumn.get(col);
        const rowIndex = group.indexOf(task);
        const groupHeight = group.length * V_SPACING;
        const offsetY = (totalHeight - groupHeight) / 2;
        nodes.push({
            id: task.id,
            type: "task-node",
            position: {
                x: (col + 1) * H_SPACING,
                y: offsetY + rowIndex * V_SPACING,
            },
            data: {
                label: task.name,
                status: task.status,
                agentId: task.agentId,
            },
        });
    }
    // End node
    nodes.push({
        id: "__end",
        type: "end-node",
        position: {
            x: (maxCol + 2) * H_SPACING,
            y: startY - 20,
        },
        data: {},
    });
    const edges = [];
    // Edges from start to tasks with no dependencies
    for (const task of tasks) {
        if (task.dependsOn.length === 0) {
            edges.push({
                id: `__start->${task.id}`,
                source: "__start",
                target: task.id,
                animated: isActiveTask(task.status),
                style: {
                    stroke: isActiveTask(task.status) ? "#CBFB00" : "#3f3f46",
                },
                markerEnd: {
                    type: MarkerType.ArrowClosed,
                    color: isActiveTask(task.status) ? "#CBFB00" : "#3f3f46",
                },
            });
        }
    }
    // Edges between tasks
    const taskMap = new Map(tasks.map((t) => [t.id, t]));
    for (const task of tasks) {
        for (const depId of task.dependsOn) {
            if (!taskMap.has(depId))
                continue;
            const active = isActiveTask(task.status);
            edges.push({
                id: `${depId}->${task.id}`,
                source: depId,
                target: task.id,
                animated: active,
                style: {
                    stroke: active ? "#CBFB00" : "#3f3f46",
                },
                markerEnd: {
                    type: MarkerType.ArrowClosed,
                    color: active ? "#CBFB00" : "#3f3f46",
                },
            });
        }
    }
    // Edges from tasks with no dependents to end
    const hasDependents = new Set(tasks.flatMap((t) => t.dependsOn));
    for (const task of tasks) {
        if (!hasDependents.has(task.id)) {
            const active = task.status === TaskStatus.Completed;
            edges.push({
                id: `${task.id}->__end`,
                source: task.id,
                target: "__end",
                animated: false,
                style: {
                    stroke: active ? "#22c55e" : "#3f3f46",
                },
                markerEnd: {
                    type: MarkerType.ArrowClosed,
                    color: active ? "#22c55e" : "#3f3f46",
                },
            });
        }
    }
    return { nodes, edges };
}
//# sourceMappingURL=dag-layout.js.map