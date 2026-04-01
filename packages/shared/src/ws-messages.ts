import type { Event } from "./models.js";

// --- Server messages ---

export interface EventBroadcastMessage {
  type: "event_broadcast";
  event: Event;
}

export interface ConnectionAckMessage {
  type: "connection_ack";
}

export interface ErrorMessage {
  type: "error";
  message: string;
}

export type ServerMessage =
  | EventBroadcastMessage
  | ConnectionAckMessage
  | ErrorMessage;

// --- Client messages ---

export interface SubscribeWorkflowMessage {
  type: "subscribe_workflow";
  workflowId: string;
}

export interface UnsubscribeWorkflowMessage {
  type: "unsubscribe_workflow";
}

export interface PingMessage {
  type: "ping";
}

export type ClientMessage =
  | SubscribeWorkflowMessage
  | UnsubscribeWorkflowMessage
  | PingMessage;
