export enum WorkflowStatus {
  Pending = "pending",
  Running = "running",
  PausedAtGate = "paused_at_gate",
  Completed = "completed",
  Failed = "failed",
}

export enum TaskStatus {
  Pending = "pending",
  Queued = "queued",
  Running = "running",
  WaitingGate = "waiting_gate",
  WaitingAnswer = "waiting_answer",
  Completed = "completed",
  Failed = "failed",
}

export enum AgentStatus {
  Starting = "starting",
  Running = "running",
  Idle = "idle",
  Stopped = "stopped",
  Crashed = "crashed",
}

export enum GateStatus {
  Pending = "pending",
  Waiting = "waiting",
  Approved = "approved",
  Rejected = "rejected",
}

export enum TaskMode {
  OneShot = "one_shot",
  Guided = "guided",
}

export interface Workflow {
  id: string;
  name: string;
  status: WorkflowStatus;
  sourceType: string;
  sourceRef: string;
  config: Record<string, unknown>;
  tokensUsed: number;
  createdAt: string;
  updatedAt: string;
}

export interface Task {
  id: string;
  workflowId: string;
  name: string;
  status: TaskStatus;
  mode: TaskMode;
  agentId: string | null;
  dependsOn: string[];
  context: Record<string, unknown>;
  order: number;
  createdAt: string;
}

export interface Agent {
  id: string;
  containerId: string;
  templateId: string;
  status: AgentStatus;
  resources: Record<string, unknown>;
  gitBranch: string;
  sessionId: string;
  sessionVolume: string;
  createdAt: string;
  stoppedAt: string | null;
}

export interface Gate {
  id: string;
  taskId: string;
  type: string;
  status: GateStatus;
  payload: Record<string, unknown>;
  resolution: Record<string, unknown> | null;
  resolvedAt: string | null;
}

export interface AgentTemplate {
  id: string;
  name: string;
  description: string;
  baseImage: string;
  mcpTools: string[];
  systemPrompt: string;
  defaultGates: Record<string, unknown>;
  resources: Record<string, unknown>;
}

export interface AgentQuestion {
  id: string;
  taskId: string;
  question: string;
  answer: string | null;
  createdAt: string;
  answeredAt: string | null;
}

export interface Event {
  id: string;
  workflowId: string;
  type: string;
  payload: Record<string, unknown>;
  sequence: number;
  createdAt: string;
}
