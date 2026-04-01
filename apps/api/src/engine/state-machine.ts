import { PrismaClient } from "@prisma/client";
import { EventType } from "@bees/shared";
import type { EventPayload } from "@bees/shared";
import { appendEvent } from "./events";
import { scheduleTasks } from "./scheduler";

/**
 * Process an event through the state machine.
 * Updates materialized tables (Workflow, Task, Agent, Gate) based on the event type.
 * Returns side effects that the caller should execute (e.g., spawn agent, send notification).
 */
export interface SideEffect {
  type:
    | "spawn_agent"
    | "stop_agent"
    | "notify_gate"
    | "notify_question"
    | "signal_agent_continue"
    | "signal_agent_feedback"
    | "check_workflow_completion";
  payload: Record<string, unknown>;
}

export async function processEvent(
  prisma: PrismaClient,
  event: { workflowId: string; type: string; payload: Record<string, unknown> }
): Promise<SideEffect[]> {
  const payload = event.payload as unknown as EventPayload;
  const effects: SideEffect[] = [];

  switch (payload.type) {
    case EventType.WorkflowCreated: {
      await prisma.workflow.update({
        where: { id: event.workflowId },
        data: { status: "PENDING" },
      });
      break;
    }

    case EventType.WorkflowDecomposed: {
      await prisma.workflow.update({
        where: { id: event.workflowId },
        data: { status: "RUNNING" },
      });
      // Schedule any tasks with no dependencies
      const newEffects = await scheduleTasks(prisma, event.workflowId);
      effects.push(...newEffects);
      break;
    }

    case EventType.TaskQueued: {
      await prisma.task.update({
        where: { id: payload.taskId },
        data: { status: "QUEUED" },
      });
      effects.push({
        type: "spawn_agent",
        payload: { taskId: payload.taskId, workflowId: event.workflowId },
      });
      break;
    }

    case EventType.TaskStarted: {
      await prisma.task.update({
        where: { id: payload.taskId },
        data: {
          status: "RUNNING",
          agentId: payload.agentId,
        },
      });
      await prisma.agent.update({
        where: { id: payload.agentId },
        data: { status: "RUNNING" },
      });
      break;
    }

    case EventType.TaskProgress: {
      // Progress events are informational — no state change needed
      // They're stored in the event log for history
      break;
    }

    case EventType.GateWaiting: {
      await prisma.task.update({
        where: { id: payload.taskId },
        data: { status: "WAITING_GATE" },
      });
      await prisma.gate.update({
        where: { id: payload.gateId },
        data: {
          status: "WAITING",
          payload: payload.payload as Record<string, unknown>,
        },
      });
      // Update workflow status
      await prisma.workflow.update({
        where: { id: event.workflowId },
        data: { status: "PAUSED_AT_GATE" },
      });
      effects.push({
        type: "notify_gate",
        payload: {
          gateId: payload.gateId,
          taskId: payload.taskId,
          workflowId: event.workflowId,
        },
      });
      break;
    }

    case EventType.GateApproved: {
      await prisma.gate.update({
        where: { id: payload.gateId },
        data: {
          status: "APPROVED",
          resolution: payload.resolution as Record<string, unknown>,
          resolvedAt: new Date(),
        },
      });
      await prisma.task.update({
        where: { id: payload.taskId },
        data: { status: "RUNNING" },
      });
      // Check if workflow should go back to RUNNING
      await updateWorkflowStatus(prisma, event.workflowId);
      effects.push({
        type: "signal_agent_continue",
        payload: { taskId: payload.taskId, gateId: payload.gateId },
      });
      break;
    }

    case EventType.GateRejected: {
      await prisma.gate.update({
        where: { id: payload.gateId },
        data: {
          status: "REJECTED",
          resolution: payload.resolution as Record<string, unknown>,
          resolvedAt: new Date(),
        },
      });
      await prisma.task.update({
        where: { id: payload.taskId },
        data: { status: "RUNNING" },
      });
      await updateWorkflowStatus(prisma, event.workflowId);
      effects.push({
        type: "signal_agent_feedback",
        payload: {
          taskId: payload.taskId,
          gateId: payload.gateId,
          resolution: payload.resolution,
        },
      });
      break;
    }

    case EventType.TaskCompleted: {
      const task = await prisma.task.update({
        where: { id: payload.taskId },
        data: { status: "COMPLETED" },
        include: { agent: true },
      });
      if (task.agent) {
        await prisma.agent.update({
          where: { id: task.agent.id },
          data: { status: "STOPPED", stoppedAt: new Date() },
        });
        effects.push({
          type: "stop_agent",
          payload: { agentId: task.agent.id },
        });
      }
      // Schedule dependent tasks
      const newEffects = await scheduleTasks(prisma, event.workflowId);
      effects.push(...newEffects);
      // Check if all tasks are done
      effects.push({
        type: "check_workflow_completion",
        payload: { workflowId: event.workflowId },
      });
      break;
    }

    case EventType.TaskFailed: {
      const failedTask = await prisma.task.update({
        where: { id: payload.taskId },
        data: { status: "FAILED" },
        include: { agent: true },
      });
      if (failedTask.agent) {
        await prisma.agent.update({
          where: { id: failedTask.agent.id },
          data: { status: "CRASHED", stoppedAt: new Date() },
        });
        effects.push({
          type: "stop_agent",
          payload: { agentId: failedTask.agent.id },
        });
      }
      // Check if workflow should be marked as failed
      await prisma.workflow.update({
        where: { id: event.workflowId },
        data: { status: "FAILED" },
      });
      break;
    }

    case EventType.WorkflowCompleted: {
      await prisma.workflow.update({
        where: { id: event.workflowId },
        data: { status: "COMPLETED" },
      });
      break;
    }

    case EventType.AgentLog: {
      // Logs are stored in the event log only — no materialized state change
      break;
    }

    case EventType.AgentQuestion: {
      await prisma.task.update({
        where: { id: payload.taskId },
        data: { status: "WAITING_ANSWER" },
      });
      effects.push({
        type: "notify_question",
        payload: {
          questionId: payload.questionId,
          taskId: payload.taskId,
          workflowId: event.workflowId,
        },
      });
      break;
    }

    case EventType.AgentAnswer: {
      await prisma.agentQuestion.update({
        where: { id: payload.questionId },
        data: {
          answer: payload.answer,
          answeredAt: new Date(),
        },
      });
      await prisma.task.update({
        where: { id: payload.taskId },
        data: { status: "RUNNING" },
      });
      effects.push({
        type: "signal_agent_continue",
        payload: { taskId: payload.taskId, questionId: payload.questionId },
      });
      break;
    }
  }

  return effects;
}

/**
 * Check if all tasks in a workflow are completed and emit workflow.completed if so.
 */
export async function checkWorkflowCompletion(
  prisma: PrismaClient,
  workflowId: string
): Promise<boolean> {
  const tasks = await prisma.task.findMany({
    where: { workflowId },
    select: { status: true },
  });

  const allCompleted = tasks.every((t) => t.status === "COMPLETED");
  if (allCompleted && tasks.length > 0) {
    await appendEvent(prisma, workflowId, {
      type: EventType.WorkflowCompleted,
      workflowId,
    });
    return true;
  }
  return false;
}

/**
 * Update workflow status based on current task states.
 */
async function updateWorkflowStatus(
  prisma: PrismaClient,
  workflowId: string
) {
  const tasks = await prisma.task.findMany({
    where: { workflowId },
    select: { status: true },
  });

  const hasWaiting = tasks.some(
    (t) => t.status === "WAITING_GATE" || t.status === "WAITING_ANSWER"
  );
  const hasRunning = tasks.some(
    (t) => t.status === "RUNNING" || t.status === "QUEUED"
  );

  if (hasWaiting && !hasRunning) {
    await prisma.workflow.update({
      where: { id: workflowId },
      data: { status: "PAUSED_AT_GATE" },
    });
  } else if (hasRunning || hasWaiting) {
    await prisma.workflow.update({
      where: { id: workflowId },
      data: { status: "RUNNING" },
    });
  }
}
