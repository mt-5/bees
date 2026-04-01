import type { AgentTemplate } from "@bees/shared";
export declare const useTemplatesStore: import("pinia").StoreDefinition<"templates", Pick<{
    templates: import("vue").Ref<{
        id: string;
        name: string;
        description: string;
        baseImage: string;
        mcpTools: string[];
        systemPrompt: string;
        defaultGates: Record<string, unknown>;
        resources: Record<string, unknown>;
    }[], AgentTemplate[] | {
        id: string;
        name: string;
        description: string;
        baseImage: string;
        mcpTools: string[];
        systemPrompt: string;
        defaultGates: Record<string, unknown>;
        resources: Record<string, unknown>;
    }[]>;
    loading: import("vue").Ref<boolean, boolean>;
    templateList: import("vue").ComputedRef<{
        id: string;
        name: string;
        description: string;
        baseImage: string;
        mcpTools: string[];
        systemPrompt: string;
        defaultGates: Record<string, unknown>;
        resources: Record<string, unknown>;
    }[]>;
    fetchTemplates: () => Promise<void>;
    createTemplate: (data: Omit<AgentTemplate, "id">) => Promise<AgentTemplate>;
    updateTemplate: (id: string, data: Partial<Omit<AgentTemplate, "id">>) => Promise<AgentTemplate>;
    deleteTemplate: (id: string) => Promise<void>;
}, "loading" | "templates">, Pick<{
    templates: import("vue").Ref<{
        id: string;
        name: string;
        description: string;
        baseImage: string;
        mcpTools: string[];
        systemPrompt: string;
        defaultGates: Record<string, unknown>;
        resources: Record<string, unknown>;
    }[], AgentTemplate[] | {
        id: string;
        name: string;
        description: string;
        baseImage: string;
        mcpTools: string[];
        systemPrompt: string;
        defaultGates: Record<string, unknown>;
        resources: Record<string, unknown>;
    }[]>;
    loading: import("vue").Ref<boolean, boolean>;
    templateList: import("vue").ComputedRef<{
        id: string;
        name: string;
        description: string;
        baseImage: string;
        mcpTools: string[];
        systemPrompt: string;
        defaultGates: Record<string, unknown>;
        resources: Record<string, unknown>;
    }[]>;
    fetchTemplates: () => Promise<void>;
    createTemplate: (data: Omit<AgentTemplate, "id">) => Promise<AgentTemplate>;
    updateTemplate: (id: string, data: Partial<Omit<AgentTemplate, "id">>) => Promise<AgentTemplate>;
    deleteTemplate: (id: string) => Promise<void>;
}, "templateList">, Pick<{
    templates: import("vue").Ref<{
        id: string;
        name: string;
        description: string;
        baseImage: string;
        mcpTools: string[];
        systemPrompt: string;
        defaultGates: Record<string, unknown>;
        resources: Record<string, unknown>;
    }[], AgentTemplate[] | {
        id: string;
        name: string;
        description: string;
        baseImage: string;
        mcpTools: string[];
        systemPrompt: string;
        defaultGates: Record<string, unknown>;
        resources: Record<string, unknown>;
    }[]>;
    loading: import("vue").Ref<boolean, boolean>;
    templateList: import("vue").ComputedRef<{
        id: string;
        name: string;
        description: string;
        baseImage: string;
        mcpTools: string[];
        systemPrompt: string;
        defaultGates: Record<string, unknown>;
        resources: Record<string, unknown>;
    }[]>;
    fetchTemplates: () => Promise<void>;
    createTemplate: (data: Omit<AgentTemplate, "id">) => Promise<AgentTemplate>;
    updateTemplate: (id: string, data: Partial<Omit<AgentTemplate, "id">>) => Promise<AgentTemplate>;
    deleteTemplate: (id: string) => Promise<void>;
}, "fetchTemplates" | "createTemplate" | "updateTemplate" | "deleteTemplate">>;
//# sourceMappingURL=templates.d.ts.map