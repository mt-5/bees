export enum EventType {
  WorkflowCreated = "workflow.created",
  WorkflowDecomposed = "workflow.decomposed",
  TaskQueued = "task.queued",
  TaskStarted = "task.started",
  TaskProgress = "task.progress",
  GateWaiting = "gate.waiting",
  GateApproved = "gate.approved",
  GateRejected = "gate.rejected",
  TaskCompleted = "task.completed",
  TaskFailed = "task.failed",
  WorkflowCompleted = "workflow.completed",
  AgentLog = "agent.log",
  AgentQuestion = "agent.question",
  AgentAnswer = "agent.answer",
}

export interface WorkflowCreatedPayload {
  type: EventType.WorkflowCreated;
  workflowId: string;
  name: string;
}

export interface WorkflowDecomposedPayload {
  type: EventType.WorkflowDecomposed;
  workflowId: string;
  taskIds: string[];
}

export interface TaskQueuedPayload {
  type: EventType.TaskQueued;
  taskId: string;
  workflowId: string;
}

export interface TaskStartedPayload {
  type: EventType.TaskStarted;
  taskId: string;
  agentId: string;
}

export interface TaskProgressPayload {
  type: EventType.TaskProgress;
  taskId: string;
  message: string;
}

export interface GateWaitingPayload {
  type: EventType.GateWaiting;
  gateId: string;
  taskId: string;
  gateType: string;
  payload: Record<string, unknown>;
}

export interface GateApprovedPayload {
  type: EventType.GateApproved;
  gateId: string;
  taskId: string;
  resolution: Record<string, unknown>;
}

export interface GateRejectedPayload {
  type: EventType.GateRejected;
  gateId: string;
  taskId: string;
  resolution: Record<string, unknown>;
}

export interface TaskCompletedPayload {
  type: EventType.TaskCompleted;
  taskId: string;
  workflowId: string;
}

export interface TaskFailedPayload {
  type: EventType.TaskFailed;
  taskId: string;
  workflowId: string;
  error: string;
}

export interface WorkflowCompletedPayload {
  type: EventType.WorkflowCompleted;
  workflowId: string;
}

export interface AgentLogPayload {
  type: EventType.AgentLog;
  agentId: string;
  taskId: string;
  message: string;
  level: string;
}

export interface AgentQuestionPayload {
  type: EventType.AgentQuestion;
  questionId: string;
  taskId: string;
  question: string;
}

export interface AgentAnswerPayload {
  type: EventType.AgentAnswer;
  questionId: string;
  taskId: string;
  answer: string;
}

export type EventPayload =
  | WorkflowCreatedPayload
  | WorkflowDecomposedPayload
  | TaskQueuedPayload
  | TaskStartedPayload
  | TaskProgressPayload
  | GateWaitingPayload
  | GateApprovedPayload
  | GateRejectedPayload
  | TaskCompletedPayload
  | TaskFailedPayload
  | WorkflowCompletedPayload
  | AgentLogPayload
  | AgentQuestionPayload
  | AgentAnswerPayload;
