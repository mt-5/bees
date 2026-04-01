/**
 * Merge strategy for completed task branches.
 *
 * Handles topological ordering of task branches by dependency graph
 * and sequential rebase/merge onto the base branch, with conflict detection.
 */

import type { PrismaClient } from "@prisma/client";
import {
  mergeBranch,
  checkMergeConflicts,
  getBranchDiff,
} from "./github";

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

export interface TaskBranchInfo {
  taskId: string;
  branch: string;
  dependsOn: string[]; // task IDs this task depends on
  status: string;
}

export interface MergeConflictInfo {
  taskId: string;
  branch: string;
  message: string;
  files: string[];
}

export interface MergeResult {
  success: boolean;
  merged: string[]; // task IDs that were merged
  conflict?: MergeConflictInfo;
}

// ---------------------------------------------------------------------------
// Topological sort
// ---------------------------------------------------------------------------

/**
 * Topological sort of tasks by their dependency edges.
 * Returns task IDs in an order where every task comes after its dependencies.
 */
function topologicalSort(tasks: TaskBranchInfo[]): TaskBranchInfo[] {
  const taskMap = new Map(tasks.map((t) => [t.taskId, t]));
  const visited = new Set<string>();
  const sorted: TaskBranchInfo[] = [];

  function visit(taskId: string) {
    if (visited.has(taskId)) return;
    visited.add(taskId);

    const task = taskMap.get(taskId);
    if (!task) return;

    for (const dep of task.dependsOn) {
      visit(dep);
    }

    sorted.push(task);
  }

  for (const task of tasks) {
    visit(task.taskId);
  }

  return sorted;
}

// ---------------------------------------------------------------------------
// Merge orchestration
// ---------------------------------------------------------------------------

/**
 * Merge completed task branches into the base branch in dependency order.
 *
 * @param repo       - GitHub repo in "owner/name" format
 * @param baseBranch - The target branch (e.g. "main" or a workflow integration branch)
 * @param tasks      - Task branch metadata including dependency info
 * @returns MergeResult indicating success or the first conflict encountered
 */
export async function mergeTaskBranches(
  repo: string,
  baseBranch: string,
  tasks: TaskBranchInfo[]
): Promise<MergeResult> {
  // Only merge completed tasks
  const completedTasks = tasks.filter((t) => t.status === "COMPLETED");
  const sorted = topologicalSort(completedTasks);
  const merged: string[] = [];

  for (const task of sorted) {
    // Check for conflicts before merging
    const conflictCheck = await checkMergeConflicts(
      repo,
      baseBranch,
      task.branch
    );

    if (!conflictCheck.mergeable) {
      // Gather file-level diff info for the conflict report
      let conflictFiles: string[] = [];
      try {
        const diff = await getBranchDiff(repo, baseBranch, task.branch);
        conflictFiles = diff.files.map((f) => f.filename);
      } catch {
        // If diff fails, proceed with empty file list
      }

      return {
        success: false,
        merged,
        conflict: {
          taskId: task.taskId,
          branch: task.branch,
          message: conflictCheck.message,
          files: conflictFiles,
        },
      };
    }

    // Perform the merge
    await mergeBranch(repo, task.branch, baseBranch);
    merged.push(task.taskId);
  }

  return { success: true, merged };
}

// ---------------------------------------------------------------------------
// Gate creation for merge conflicts
// ---------------------------------------------------------------------------

/**
 * Create a Gate record of type `merge_conflict` so the workflow pauses
 * and a human (or another agent) can resolve the conflict.
 */
export async function createMergeConflictGate(
  prisma: PrismaClient,
  taskId: string,
  conflictInfo: MergeConflictInfo
): Promise<string> {
  const task = await prisma.task.findUniqueOrThrow({
    where: { id: taskId },
    select: { workflowId: true },
  });

  const gate = await prisma.gate.create({
    data: {
      taskId,
      workflowId: task.workflowId,
      type: "merge_conflict",
      status: "WAITING",
      payload: {
        branch: conflictInfo.branch,
        message: conflictInfo.message,
        files: conflictInfo.files,
      },
    },
  });

  return gate.id;
}
