"use client";

import { useState, useTransition } from "react";
import { Alert } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Field, Input, Select, Textarea } from "@/components/ui/form-controls";
import {
  addProjectTaskCommentAction,
  createProjectTaskAction,
  updateProjectTaskAction,
  updateProjectTaskStatusAction,
} from "./actions";
import {
  projectTaskPriorities,
  projectTaskStatuses,
  type ProjectMember,
  type ProjectTask,
  type ProjectTaskComment,
  type ProjectTaskStatus,
  type ProjectTaskStatusHistory,
} from "@/lib/project-task-schema";

const taskColumns: Array<{ status: ProjectTaskStatus; label: string }> = [
  { status: "backlog", label: "Backlog" },
  { status: "todo", label: "To Do" },
  { status: "in_progress", label: "In Progress" },
  { status: "in_review", label: "In Review" },
  { status: "done", label: "Done" },
];

type ProjectTaskBoardViewProps = {
  projectId: string;
  tasks: ProjectTask[];
  comments: ProjectTaskComment[];
  history: ProjectTaskStatusHistory[];
  members: ProjectMember[];
  memberNames: Record<string, string>;
  viewerId: string;
  canManage: boolean;
  isArchived: boolean;
};

function statusLabel(status: ProjectTaskStatus): string {
  return taskColumns.find((column) => column.status === status)?.label ?? status;
}

function dateInputValue(value: string | null): string {
  return value ? new Date(value).toISOString().slice(0, 10) : "";
}

function displayDate(value: string): string {
  return new Intl.DateTimeFormat("en", { dateStyle: "medium" }).format(new Date(value));
}

function memberLabel(userId: string | null, names: Record<string, string>): string {
  if (!userId) return "Unassigned";
  return names[userId] || "Private profile";
}

function priorityTone(priority: (typeof projectTaskPriorities)[number]): "danger" | "warning" | "accent" | "muted" {
  switch (priority) {
    case "urgent":
      return "danger";
    case "high":
      return "warning";
    case "medium":
      return "accent";
    default:
      return "muted";
  }
}

export function ProjectTaskBoardView({
  projectId,
  tasks,
  comments,
  history,
  members,
  memberNames,
  viewerId,
  canManage,
  isArchived,
}: ProjectTaskBoardViewProps) {
  const [draggedTaskId, setDraggedTaskId] = useState<string | null>(null);
  const [clientError, setClientError] = useState("");
  const [isPending, startTransition] = useTransition();
  const tasksByStatus = new Map(
    taskColumns.map(({ status }) => [
      status,
      tasks.filter((task) => task.status === status),
    ]),
  );

  function moveTask(taskId: string, status: ProjectTaskStatus): void {
    const task = tasks.find((item) => item.id === taskId);
    if (!task || (!canManage && task.assignee_id !== viewerId) || isArchived) return;
    const formData = new FormData();
    formData.set("status", status);
    setClientError("");
    startTransition(() => {
      void updateProjectTaskStatusAction(projectId, taskId, formData).catch((error: unknown) => {
        setClientError(error instanceof Error ? error.message : "Unable to update task status.");
      });
    });
  }

  return (
    <div className="mt-8">
      {canManage && (
        <details className="mb-6 rounded-xl border border-[var(--border)] bg-[var(--surface)] p-5 sm:p-6">
          <summary className="cursor-pointer text-lg font-semibold">Create a task</summary>
          <form action={createProjectTaskAction.bind(null, projectId)} className="mt-5 grid gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <Field htmlFor="create-task-title" label="Task title" required>
                <Input id="create-task-title" maxLength={200} name="title" required />
              </Field>
            </div>
            <div className="sm:col-span-2">
              <Field htmlFor="create-task-description" label="Description">
                <Textarea id="create-task-description" maxLength={10000} name="description" />
              </Field>
            </div>
            <TaskFields idPrefix="create-task" memberNames={memberNames} members={members} />
            <input name="status" type="hidden" value="backlog" />
            <input name="position" type="hidden" value="0" />
            <div className="sm:col-span-2">
              <Button type="submit" variant="primary">
                Create task
              </Button>
            </div>
          </form>
        </details>
      )}

      {clientError && (
        <Alert className="mb-4" variant="error">
          {clientError}
        </Alert>
      )}
      <p aria-live="polite" className="sr-only" role="status">
        {isPending ? "Updating task." : ""}
      </p>

      <div className="grid gap-4 xl:grid-cols-5">
        {taskColumns.map(({ status, label }) => (
          <section
            aria-label={`${label} tasks`}
            className="min-h-56 rounded-xl border border-[var(--border)] bg-[var(--background)] p-3"
            key={status}
            onDragOver={(event) => {
              if (!isArchived) event.preventDefault();
            }}
            onDrop={(event) => {
              event.preventDefault();
              const taskId = event.dataTransfer.getData("text/plain") || draggedTaskId;
              if (taskId) moveTask(taskId, status);
              setDraggedTaskId(null);
            }}
          >
            <header className="flex items-center justify-between gap-2 border-b border-[var(--border)] px-1 pb-3">
              <h2 className="text-sm font-semibold">{label}</h2>
              <Badge tone="muted">
                {tasksByStatus.get(status)?.length ?? 0}
              </Badge>
            </header>
            <ul className="mt-3 space-y-3">
              {(tasksByStatus.get(status) ?? []).map((task) => {
                const canUpdate = !isArchived && (canManage || task.assignee_id === viewerId);
                const taskComments = comments.filter((comment) => comment.task_id === task.id);
                const taskHistory = history.filter((entry) => entry.task_id === task.id).slice(0, 4);

                return (
                  <li key={task.id}>
                    <article
                      className="rounded-lg border border-[var(--border)] bg-[var(--surface)] p-4 shadow-sm"
                      draggable={canUpdate}
                      onDragEnd={() => setDraggedTaskId(null)}
                      onDragStart={(event) => {
                        if (!canUpdate) return;
                        event.dataTransfer.effectAllowed = "move";
                        event.dataTransfer.setData("text/plain", task.id);
                        setDraggedTaskId(task.id);
                      }}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <h3 className="font-semibold leading-5">{task.title}</h3>
                        <Badge className="shrink-0 uppercase tracking-wide" tone={priorityTone(task.priority)}>
                          {task.priority}
                        </Badge>
                      </div>
                      {task.description && (
                        <p className="mt-2 whitespace-pre-wrap text-sm leading-5 text-[var(--muted)]">
                          {task.description}
                        </p>
                      )}
                      <dl className="mt-3 space-y-1 text-xs text-[var(--muted)]">
                        <div>
                          <dt className="inline font-medium">Assignee: </dt>
                          <dd className="inline">{memberLabel(task.assignee_id, memberNames)}</dd>
                        </div>
                        {task.due_at && (
                          <div>
                            <dt className="inline font-medium">Due: </dt>
                            <dd className="inline">
                              <time dateTime={task.due_at}>{displayDate(task.due_at)}</time>
                            </dd>
                          </div>
                        )}
                      </dl>
                      {task.labels.length > 0 && (
                        <ul aria-label="Task labels" className="mt-3 flex flex-wrap gap-1.5">
                          {task.labels.map((labelText) => (
                            <li className="rounded-full bg-[var(--background)] px-2 py-1 text-[10px] text-[var(--muted)]" key={labelText}>
                              {labelText}
                            </li>
                          ))}
                        </ul>
                      )}

                      {canUpdate && (
                        <form action={updateProjectTaskStatusAction.bind(null, projectId, task.id)} className="mt-4 flex items-end gap-2">
                          <div className="min-w-0 flex-1">
                            <Field htmlFor={`move-task-${task.id}`} label="Move task">
                              <Select className="h-10 text-sm" defaultValue={task.status} id={`move-task-${task.id}`} name="status">
                                {projectTaskStatuses.map((nextStatus) => (
                                  <option key={nextStatus} value={nextStatus}>{statusLabel(nextStatus)}</option>
                                ))}
                              </Select>
                            </Field>
                          </div>
                          <Button size="sm" type="submit" variant="outline">
                            Save
                          </Button>
                        </form>
                      )}

                      {canManage && (
                        <details className="mt-3 border-t border-[var(--border)] pt-3">
                          <summary className="cursor-pointer text-xs font-semibold text-[var(--muted)]">Edit task details</summary>
                          <form action={updateProjectTaskAction.bind(null, projectId, task.id)} className="mt-3 space-y-3">
                            <Field htmlFor={`edit-title-${task.id}`} label="Title" required>
                              <Input className="h-10 text-sm" defaultValue={task.title} id={`edit-title-${task.id}`} maxLength={200} name="title" required />
                            </Field>
                            <Field htmlFor={`edit-desc-${task.id}`} label="Description">
                              <Textarea className="min-h-20 text-sm" defaultValue={task.description} id={`edit-desc-${task.id}`} maxLength={10000} name="description" />
                            </Field>
                            <TaskFields
                              assigneeId={task.assignee_id ?? ""}
                              dueDate={dateInputValue(task.due_at)}
                              idPrefix={`edit-${task.id}`}
                              labels={task.labels.join(", ")}
                              memberNames={memberNames}
                              members={members}
                              priority={task.priority}
                            />
                            <Field htmlFor={`edit-status-${task.id}`} label="Status">
                              <Select className="h-10 text-sm" defaultValue={task.status} id={`edit-status-${task.id}`} name="status">
                                {projectTaskStatuses.map((nextStatus) => (
                                  <option key={nextStatus} value={nextStatus}>{statusLabel(nextStatus)}</option>
                                ))}
                              </Select>
                            </Field>
                            <input name="position" type="hidden" value={task.position} />
                            <Button size="sm" type="submit" variant="primary">
                              Save task
                            </Button>
                          </form>
                        </details>
                      )}

                      <details className="mt-3 border-t border-[var(--border)] pt-3">
                        <summary className="cursor-pointer text-xs font-semibold text-[var(--muted)]">
                          Comments and history ({taskComments.length})
                        </summary>
                        <ul className="mt-3 space-y-3">
                          {taskComments.map((comment) => (
                            <li className="border-l-2 border-[var(--border)] pl-3" key={comment.id}>
                              <p className="whitespace-pre-wrap text-xs leading-5">{comment.body}</p>
                              <p className="mt-1 text-[10px] text-[var(--muted)]">
                                {memberLabel(comment.author_id, memberNames)} · {displayDate(comment.created_at)}
                              </p>
                            </li>
                          ))}
                          {taskComments.length === 0 && (
                            <li className="text-xs text-[var(--muted)]">No comments yet.</li>
                          )}
                        </ul>
                        {taskHistory.length > 0 && (
                          <ul aria-label="Recent task status history" className="mt-4 space-y-1 border-t border-[var(--border)] pt-3">
                            {taskHistory.map((entry) => (
                              <li className="text-[10px] leading-4 text-[var(--muted)]" key={entry.id}>
                                {entry.from_status ? `${statusLabel(entry.from_status)} → ` : "Created in "}
                                {statusLabel(entry.to_status)} · {memberLabel(entry.actor_id, memberNames)} · {displayDate(entry.changed_at)}
                              </li>
                            ))}
                          </ul>
                        )}
                        {!isArchived && (
                          <form action={addProjectTaskCommentAction.bind(null, projectId, task.id)} className="mt-4 space-y-2">
                            <Field htmlFor={`comment-${task.id}`} label="Add a comment" required>
                              <Textarea className="min-h-16 text-sm" id={`comment-${task.id}`} maxLength={10000} name="body" required />
                            </Field>
                            <Button size="sm" type="submit" variant="outline">
                              Post comment
                            </Button>
                          </form>
                        )}
                      </details>
                    </article>
                  </li>
                );
              })}
            </ul>
            {(tasksByStatus.get(status)?.length ?? 0) === 0 && (
              <p className="px-1 py-6 text-center text-xs text-[var(--muted)]">No tasks in this column.</p>
            )}
          </section>
        ))}
      </div>
    </div>
  );
}

function TaskFields({
  idPrefix,
  members,
  memberNames,
  dueDate = "",
  labels = "",
  priority = "medium",
  assigneeId = "",
}: {
  idPrefix: string;
  members: ProjectMember[];
  memberNames: Record<string, string>;
  dueDate?: string;
  labels?: string;
  priority?: (typeof projectTaskPriorities)[number];
  assigneeId?: string;
}) {
  return (
    <>
      <Field htmlFor={`${idPrefix}-priority`} label="Priority">
        <Select defaultValue={priority} id={`${idPrefix}-priority`} name="priority">
          {projectTaskPriorities.map((value) => (
            <option key={value} value={value}>{value[0].toUpperCase() + value.slice(1)}</option>
          ))}
        </Select>
      </Field>
      <Field htmlFor={`${idPrefix}-assignee`} label="Assignee">
        <Select defaultValue={assigneeId} id={`${idPrefix}-assignee`} name="assignee_id">
          <option value="">Unassigned</option>
          {members.map((member) => (
            <option key={member.user_id} value={member.user_id}>
              {memberNames[member.user_id] || `Account ${member.user_id.slice(0, 8)}`}
            </option>
          ))}
        </Select>
      </Field>
      <Field htmlFor={`${idPrefix}-due`} label="Due date">
        <Input defaultValue={dueDate} id={`${idPrefix}-due`} name="due_date" type="date" />
      </Field>
      <Field htmlFor={`${idPrefix}-labels`} label="Labels">
        <Input defaultValue={labels} id={`${idPrefix}-labels`} name="labels" placeholder="docs, good-first-issue" />
      </Field>
    </>
  );
}
