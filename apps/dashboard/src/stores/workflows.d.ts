import type { Workflow, Task, Agent, Gate, Event, AgentQuestion } from "@bees/shared";
export interface WorkflowDetail extends Workflow {
    tasks: Task[];
    agents: Agent[];
    gates: Gate[];
}
export declare const useWorkflowsStore: import("pinia").StoreDefinition<"workflows", Pick<{
    workflows: import("vue").Ref<Map<string, {
        id: string;
        name: string;
        status: import("@bees/shared").WorkflowStatus;
        sourceType: string;
        sourceRef: string;
        config: Record<string, unknown>;
        tokensUsed: number;
        createdAt: string;
        updatedAt: string;
    }> & Omit<Map<string, Workflow>, keyof Map<any, any>>, Map<string, Workflow> | (Map<string, {
        id: string;
        name: string;
        status: import("@bees/shared").WorkflowStatus;
        sourceType: string;
        sourceRef: string;
        config: Record<string, unknown>;
        tokensUsed: number;
        createdAt: string;
        updatedAt: string;
    }> & Omit<Map<string, Workflow>, keyof Map<any, any>>)>;
    currentWorkflow: import("vue").Ref<{
        tasks: {
            id: string;
            workflowId: string;
            name: string;
            status: import("@bees/shared").TaskStatus;
            mode: import("@bees/shared").TaskMode;
            agentId: string | null;
            dependsOn: string[];
            context: Record<string, unknown>;
            order: number;
            createdAt: string;
        }[];
        agents: {
            id: string;
            containerId: string;
            templateId: string;
            status: import("@bees/shared").AgentStatus;
            resources: Record<string, unknown>;
            gitBranch: string;
            sessionId: string;
            sessionVolume: string;
            createdAt: string;
            stoppedAt: string | null;
        }[];
        gates: {
            id: string;
            taskId: string;
            type: string;
            status: import("@bees/shared").GateStatus;
            payload: Record<string, unknown>;
            resolution: Record<string, unknown> | null;
            resolvedAt: string | null;
        }[];
        id: string;
        name: string;
        status: import("@bees/shared").WorkflowStatus;
        sourceType: string;
        sourceRef: string;
        config: Record<string, unknown>;
        tokensUsed: number;
        createdAt: string;
        updatedAt: string;
    } | null, WorkflowDetail | {
        tasks: {
            id: string;
            workflowId: string;
            name: string;
            status: import("@bees/shared").TaskStatus;
            mode: import("@bees/shared").TaskMode;
            agentId: string | null;
            dependsOn: string[];
            context: Record<string, unknown>;
            order: number;
            createdAt: string;
        }[];
        agents: {
            id: string;
            containerId: string;
            templateId: string;
            status: import("@bees/shared").AgentStatus;
            resources: Record<string, unknown>;
            gitBranch: string;
            sessionId: string;
            sessionVolume: string;
            createdAt: string;
            stoppedAt: string | null;
        }[];
        gates: {
            id: string;
            taskId: string;
            type: string;
            status: import("@bees/shared").GateStatus;
            payload: Record<string, unknown>;
            resolution: Record<string, unknown> | null;
            resolvedAt: string | null;
        }[];
        id: string;
        name: string;
        status: import("@bees/shared").WorkflowStatus;
        sourceType: string;
        sourceRef: string;
        config: Record<string, unknown>;
        tokensUsed: number;
        createdAt: string;
        updatedAt: string;
    } | null>;
    loading: import("vue").Ref<boolean, boolean>;
    workflowList: import("vue").ComputedRef<{
        id: string;
        name: string;
        status: import("@bees/shared").WorkflowStatus;
        sourceType: string;
        sourceRef: string;
        config: Record<string, unknown>;
        tokensUsed: number;
        createdAt: string;
        updatedAt: string;
    }[]>;
    questions: import("vue").Ref<Map<string, {
        id: string;
        taskId: string;
        question: string;
        answer: string | null;
        createdAt: string;
        answeredAt: string | null;
    }[]> & Omit<Map<string, AgentQuestion[]>, keyof Map<any, any>>, Map<string, AgentQuestion[]> | (Map<string, {
        id: string;
        taskId: string;
        question: string;
        answer: string | null;
        createdAt: string;
        answeredAt: string | null;
    }[]> & Omit<Map<string, AgentQuestion[]>, keyof Map<any, any>>)>;
    fetchWorkflows: () => Promise<void>;
    fetchWorkflow: (id: string) => Promise<void>;
    createWorkflow: (data: {
        name: string;
        sourceType: string;
        tasks: {
            name: string;
        }[];
    }) => Promise<Workflow>;
    deleteWorkflow: (id: string) => Promise<void>;
    fetchQuestions: (taskId: string) => Promise<void>;
    answerQuestion: (taskId: string, questionId: string, answer: string) => Promise<void>;
    handleEvent: (event: Event) => void;
}, "workflows" | "currentWorkflow" | "loading" | "questions">, Pick<{
    workflows: import("vue").Ref<Map<string, {
        id: string;
        name: string;
        status: import("@bees/shared").WorkflowStatus;
        sourceType: string;
        sourceRef: string;
        config: Record<string, unknown>;
        tokensUsed: number;
        createdAt: string;
        updatedAt: string;
    }> & Omit<Map<string, Workflow>, keyof Map<any, any>>, Map<string, Workflow> | (Map<string, {
        id: string;
        name: string;
        status: import("@bees/shared").WorkflowStatus;
        sourceType: string;
        sourceRef: string;
        config: Record<string, unknown>;
        tokensUsed: number;
        createdAt: string;
        updatedAt: string;
    }> & Omit<Map<string, Workflow>, keyof Map<any, any>>)>;
    currentWorkflow: import("vue").Ref<{
        tasks: {
            id: string;
            workflowId: string;
            name: string;
            status: import("@bees/shared").TaskStatus;
            mode: import("@bees/shared").TaskMode;
            agentId: string | null;
            dependsOn: string[];
            context: Record<string, unknown>;
            order: number;
            createdAt: string;
        }[];
        agents: {
            id: string;
            containerId: string;
            templateId: string;
            status: import("@bees/shared").AgentStatus;
            resources: Record<string, unknown>;
            gitBranch: string;
            sessionId: string;
            sessionVolume: string;
            createdAt: string;
            stoppedAt: string | null;
        }[];
        gates: {
            id: string;
            taskId: string;
            type: string;
            status: import("@bees/shared").GateStatus;
            payload: Record<string, unknown>;
            resolution: Record<string, unknown> | null;
            resolvedAt: string | null;
        }[];
        id: string;
        name: string;
        status: import("@bees/shared").WorkflowStatus;
        sourceType: string;
        sourceRef: string;
        config: Record<string, unknown>;
        tokensUsed: number;
        createdAt: string;
        updatedAt: string;
    } | null, WorkflowDetail | {
        tasks: {
            id: string;
            workflowId: string;
            name: string;
            status: import("@bees/shared").TaskStatus;
            mode: import("@bees/shared").TaskMode;
            agentId: string | null;
            dependsOn: string[];
            context: Record<string, unknown>;
            order: number;
            createdAt: string;
        }[];
        agents: {
            id: string;
            containerId: string;
            templateId: string;
            status: import("@bees/shared").AgentStatus;
            resources: Record<string, unknown>;
            gitBranch: string;
            sessionId: string;
            sessionVolume: string;
            createdAt: string;
            stoppedAt: string | null;
        }[];
        gates: {
            id: string;
            taskId: string;
            type: string;
            status: import("@bees/shared").GateStatus;
            payload: Record<string, unknown>;
            resolution: Record<string, unknown> | null;
            resolvedAt: string | null;
        }[];
        id: string;
        name: string;
        status: import("@bees/shared").WorkflowStatus;
        sourceType: string;
        sourceRef: string;
        config: Record<string, unknown>;
        tokensUsed: number;
        createdAt: string;
        updatedAt: string;
    } | null>;
    loading: import("vue").Ref<boolean, boolean>;
    workflowList: import("vue").ComputedRef<{
        id: string;
        name: string;
        status: import("@bees/shared").WorkflowStatus;
        sourceType: string;
        sourceRef: string;
        config: Record<string, unknown>;
        tokensUsed: number;
        createdAt: string;
        updatedAt: string;
    }[]>;
    questions: import("vue").Ref<Map<string, {
        id: string;
        taskId: string;
        question: string;
        answer: string | null;
        createdAt: string;
        answeredAt: string | null;
    }[]> & Omit<Map<string, AgentQuestion[]>, keyof Map<any, any>>, Map<string, AgentQuestion[]> | (Map<string, {
        id: string;
        taskId: string;
        question: string;
        answer: string | null;
        createdAt: string;
        answeredAt: string | null;
    }[]> & Omit<Map<string, AgentQuestion[]>, keyof Map<any, any>>)>;
    fetchWorkflows: () => Promise<void>;
    fetchWorkflow: (id: string) => Promise<void>;
    createWorkflow: (data: {
        name: string;
        sourceType: string;
        tasks: {
            name: string;
        }[];
    }) => Promise<Workflow>;
    deleteWorkflow: (id: string) => Promise<void>;
    fetchQuestions: (taskId: string) => Promise<void>;
    answerQuestion: (taskId: string, questionId: string, answer: string) => Promise<void>;
    handleEvent: (event: Event) => void;
}, "workflowList">, Pick<{
    workflows: import("vue").Ref<Map<string, {
        id: string;
        name: string;
        status: import("@bees/shared").WorkflowStatus;
        sourceType: string;
        sourceRef: string;
        config: Record<string, unknown>;
        tokensUsed: number;
        createdAt: string;
        updatedAt: string;
    }> & Omit<Map<string, Workflow>, keyof Map<any, any>>, Map<string, Workflow> | (Map<string, {
        id: string;
        name: string;
        status: import("@bees/shared").WorkflowStatus;
        sourceType: string;
        sourceRef: string;
        config: Record<string, unknown>;
        tokensUsed: number;
        createdAt: string;
        updatedAt: string;
    }> & Omit<Map<string, Workflow>, keyof Map<any, any>>)>;
    currentWorkflow: import("vue").Ref<{
        tasks: {
            id: string;
            workflowId: string;
            name: string;
            status: import("@bees/shared").TaskStatus;
            mode: import("@bees/shared").TaskMode;
            agentId: string | null;
            dependsOn: string[];
            context: Record<string, unknown>;
            order: number;
            createdAt: string;
        }[];
        agents: {
            id: string;
            containerId: string;
            templateId: string;
            status: import("@bees/shared").AgentStatus;
            resources: Record<string, unknown>;
            gitBranch: string;
            sessionId: string;
            sessionVolume: string;
            createdAt: string;
            stoppedAt: string | null;
        }[];
        gates: {
            id: string;
            taskId: string;
            type: string;
            status: import("@bees/shared").GateStatus;
            payload: Record<string, unknown>;
            resolution: Record<string, unknown> | null;
            resolvedAt: string | null;
        }[];
        id: string;
        name: string;
        status: import("@bees/shared").WorkflowStatus;
        sourceType: string;
        sourceRef: string;
        config: Record<string, unknown>;
        tokensUsed: number;
        createdAt: string;
        updatedAt: string;
    } | null, WorkflowDetail | {
        tasks: {
            id: string;
            workflowId: string;
            name: string;
            status: import("@bees/shared").TaskStatus;
            mode: import("@bees/shared").TaskMode;
            agentId: string | null;
            dependsOn: string[];
            context: Record<string, unknown>;
            order: number;
            createdAt: string;
        }[];
        agents: {
            id: string;
            containerId: string;
            templateId: string;
            status: import("@bees/shared").AgentStatus;
            resources: Record<string, unknown>;
            gitBranch: string;
            sessionId: string;
            sessionVolume: string;
            createdAt: string;
            stoppedAt: string | null;
        }[];
        gates: {
            id: string;
            taskId: string;
            type: string;
            status: import("@bees/shared").GateStatus;
            payload: Record<string, unknown>;
            resolution: Record<string, unknown> | null;
            resolvedAt: string | null;
        }[];
        id: string;
        name: string;
        status: import("@bees/shared").WorkflowStatus;
        sourceType: string;
        sourceRef: string;
        config: Record<string, unknown>;
        tokensUsed: number;
        createdAt: string;
        updatedAt: string;
    } | null>;
    loading: import("vue").Ref<boolean, boolean>;
    workflowList: import("vue").ComputedRef<{
        id: string;
        name: string;
        status: import("@bees/shared").WorkflowStatus;
        sourceType: string;
        sourceRef: string;
        config: Record<string, unknown>;
        tokensUsed: number;
        createdAt: string;
        updatedAt: string;
    }[]>;
    questions: import("vue").Ref<Map<string, {
        id: string;
        taskId: string;
        question: string;
        answer: string | null;
        createdAt: string;
        answeredAt: string | null;
    }[]> & Omit<Map<string, AgentQuestion[]>, keyof Map<any, any>>, Map<string, AgentQuestion[]> | (Map<string, {
        id: string;
        taskId: string;
        question: string;
        answer: string | null;
        createdAt: string;
        answeredAt: string | null;
    }[]> & Omit<Map<string, AgentQuestion[]>, keyof Map<any, any>>)>;
    fetchWorkflows: () => Promise<void>;
    fetchWorkflow: (id: string) => Promise<void>;
    createWorkflow: (data: {
        name: string;
        sourceType: string;
        tasks: {
            name: string;
        }[];
    }) => Promise<Workflow>;
    deleteWorkflow: (id: string) => Promise<void>;
    fetchQuestions: (taskId: string) => Promise<void>;
    answerQuestion: (taskId: string, questionId: string, answer: string) => Promise<void>;
    handleEvent: (event: Event) => void;
}, "fetchWorkflows" | "fetchWorkflow" | "createWorkflow" | "deleteWorkflow" | "fetchQuestions" | "answerQuestion" | "handleEvent">>;
//# sourceMappingURL=workflows.d.ts.map