import type { Task } from "@bees/shared";
import type { Node, Edge } from "@vue-flow/core";
interface DagResult {
    nodes: Node[];
    edges: Edge[];
}
export declare function buildDagLayout(tasks: Task[]): DagResult;
export {};
//# sourceMappingURL=dag-layout.d.ts.map