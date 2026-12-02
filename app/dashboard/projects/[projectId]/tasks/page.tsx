import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { z } from "zod";
import { PageShell } from "@/components/layout/page-shell";
import { Alert } from "@/components/ui/alert";
import { EmptyState } from "@/components/ui/empty-state";
import { requireVerifiedUser } from "@/lib/auth/require-verified-user";
import { getProjectTaskBoard } from "@/lib/project-tasks";
import { ProjectTaskBoardView } from "./project-task-board";

export const metadata: Metadata = {
  title: "Project task workspace",
  robots: { index: false, follow: false },
};

export const instant = false;

type ProjectTaskPageProps = {
  params: Promise<{ projectId: string }>;
  searchParams: Promise<{
    error?: string | string[];
    updated?: string | string[];
    comment?: string | string[];
  }>;
};

const updateMessages: Record<string, string> = {
  created: "Task created.",
  saved: "Task updated.",
};

function first(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

export default async function ProjectTaskPage({ params, searchParams }: ProjectTaskPageProps) {
  const [{ projectId }, query] = await Promise.all([params, searchParams]);
  if (!z.string().uuid().safeParse(projectId).success) notFound();

  await requireVerifiedUser();
  const board = await getProjectTaskBoard(projectId);
  if (!board) notFound();
  const errorMessage = first(query.error);
  const updateMessage = updateMessages[first(query.updated) ?? ""];
  const commentPosted = first(query.comment) === "posted";

  return (
    <PageShell
      backHref="/dashboard/projects"
      backLabel="My projects"
      description="Coordinate project work, track task status, and share updates with your team."
      eyebrow="Workspace"
      title={`${board.project.title} workspace`}
    >
      <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
        <Link className="text-sm font-semibold text-[var(--accent-fg)] hover:underline" href="/dashboard/projects">
          My projects
        </Link>
        <Link className="text-sm font-semibold text-[var(--accent-fg)] hover:underline" href={`/projects/${board.project.slug}`}>
          Public project details
        </Link>
        <Link className="text-sm font-semibold text-[var(--accent-fg)] hover:underline" href={`/dashboard/projects/${projectId}/discussions`}>
          Project discussions
        </Link>
        <Link className="text-sm font-semibold text-[var(--accent-fg)] hover:underline" href={`/dashboard/projects/${projectId}/documentation`}>
          Project documentation
        </Link>
      </div>

      {errorMessage && (
        <Alert className="mt-6" variant="error">
          {errorMessage}
        </Alert>
      )}
      {updateMessage && (
        <Alert className="mt-6" variant="success">
          {updateMessage}
        </Alert>
      )}
      {commentPosted && (
        <Alert className="mt-6" variant="success">
          Comment posted.
        </Alert>
      )}

      {!board.hasAccess ? (
        <div className="mt-8">
          <EmptyState
            actionHref={`/projects/${board.project.slug}`}
            actionLabel="View public project"
            description="Task boards are available to active project members and authorized project managers. You can still read the public project information."
            title="Project workspace access is limited"
          />
        </div>
      ) : (
        <>
          {board.project.status === "archived" && (
            <Alert className="mt-6" variant="info">
              This project is archived. Tasks and comments are available as read-only history.
            </Alert>
          )}
          {board.totalTasks > board.tasks.length && (
            <Alert className="mt-6" variant="warning">
              Showing up to 1,000 tasks. Contact a project manager if you need help finding another task.
            </Alert>
          )}
          <ProjectTaskBoardView
            canManage={board.canManage && board.project.status !== "archived"}
            comments={board.comments}
            history={board.history}
            isArchived={board.project.status === "archived"}
            memberNames={board.memberNames}
            members={board.members}
            projectId={projectId}
            tasks={board.tasks}
            viewerId={board.viewerId}
          />
        </>
      )}
    </PageShell>
  );
}
