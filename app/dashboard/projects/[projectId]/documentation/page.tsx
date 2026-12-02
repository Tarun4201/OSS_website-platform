import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { z } from "zod";
import { PageShell } from "@/components/layout/page-shell";
import { Alert } from "@/components/ui/alert";
import { Badge, StatusBadge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { requireVerifiedUser } from "@/lib/auth/require-verified-user";
import { getProjectDocumentationWorkspace } from "@/lib/project-documentation";
import {
  createProjectDocumentAction,
} from "./actions";
import { ProjectDocumentEditor } from "./document-editor";

export const metadata: Metadata = {
  title: "Project documentation",
  robots: { index: false, follow: false },
};

export const instant = false;

type ProjectDocumentationPageProps = {
  params: Promise<{ projectId: string }>;
  searchParams: Promise<{ error?: string | string[] }>;
};

function first(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

function statusLabel(status: string): string {
  return status.replaceAll("_", " ").replace(/\b\w/g, (letter) => letter.toUpperCase());
}

function statusTone(status: string): "success" | "warning" | "danger" | "accent" | "neutral" {
  switch (status) {
    case "published":
      return "success";
    case "in_review":
      return "accent";
    case "changes_requested":
      return "warning";
    default:
      return "neutral";
  }
}

export default async function ProjectDocumentationPage({
  params,
  searchParams,
}: ProjectDocumentationPageProps) {
  const [{ projectId }, query] = await Promise.all([params, searchParams]);
  if (!z.string().uuid().safeParse(projectId).success) notFound();

  await requireVerifiedUser();
  const workspace = await getProjectDocumentationWorkspace(projectId);
  if (!workspace) notFound();

  return (
    <PageShell
      backHref="/dashboard/projects"
      backLabel="My projects"
      description="Maintain project onboarding and internal guides. Published documents respect the visibility of the project."
      eyebrow="Workspace"
      title={`${workspace.project.title} documentation`}
    >
      <div className="mt-6 flex flex-wrap gap-4 text-sm font-semibold">
        <Link className="text-[var(--accent-fg)] hover:underline" href="/dashboard/projects">My projects</Link>
        <Link className="text-[var(--accent-fg)] hover:underline" href={`/dashboard/projects/${projectId}/tasks`}>Task workspace</Link>
        <Link className="text-[var(--accent-fg)] hover:underline" href={`/dashboard/projects/${projectId}/discussions`}>Discussions</Link>
        <Link className="text-[var(--accent-fg)] hover:underline" href={`/projects/${workspace.project.slug}/documentation`}>Published documents</Link>
      </div>

      {first(query.error) && (
        <Alert className="mt-6" variant="error">
          {first(query.error)}
        </Alert>
      )}

      {workspace.project.status === "archived" && (
        <Alert className="mt-6" variant="info">
          This project is archived. Its published documentation remains available as read-only history.
        </Alert>
      )}

      {workspace.canManage && workspace.project.status !== "archived" && (
        <details className="mt-8 rounded-xl border border-[var(--border)] bg-[var(--surface)] p-5 sm:p-6">
          <summary className="cursor-pointer text-lg font-semibold">Create a document</summary>
          <p className="mt-2 text-sm leading-6 text-[var(--muted)]">
            New documents begin as drafts. Submit them for review before they become visible to readers.
          </p>
          <div className="mt-5">
            <ProjectDocumentEditor
              action={createProjectDocumentAction.bind(null, projectId)}
              submitLabel="Save draft"
            />
          </div>
        </details>
      )}

      <section aria-labelledby="project-documents-heading" className="mt-8">
        <h2 className="text-lg font-semibold" id="project-documents-heading">Project documents</h2>
        {workspace.documents.length === 0 ? (
          <div className="mt-4">
            <EmptyState
              description={
                workspace.canManage
                  ? "Create a draft and submit it for an authorized core-team review."
                  : "Published onboarding and project guides will appear here."
              }
              title="No published documents yet"
            />
          </div>
        ) : (
          <ul className="mt-4 grid gap-4 md:grid-cols-2">
            {workspace.documents.map((document) => (
              <li key={document.id}>
                <Card className="flex h-full flex-col justify-between p-5" interactive>
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <StatusBadge tone={statusTone(document.status)}>
                        {statusLabel(document.status)}
                      </StatusBadge>
                      <Badge tone="muted">
                        {document.visibility === "members" ? "Members only" : "Project visibility"}
                      </Badge>
                    </div>
                    <h3 className="mt-3 font-semibold">{document.title}</h3>
                    {document.summary && (
                      <p className="mt-2 text-sm leading-6 text-[var(--muted)]">{document.summary}</p>
                    )}
                    {workspace.reviewNotes[document.id] && (
                      <Alert className="mt-3" variant="warning">
                        Reviewer: {workspace.reviewNotes[document.id]}
                      </Alert>
                    )}
                  </div>
                  <div className="mt-5 flex flex-wrap gap-4 text-sm font-semibold">
                    <Link
                      className="text-[var(--accent-fg)] hover:underline"
                      href={`/dashboard/projects/${projectId}/documentation/${document.slug}`}
                    >
                      Open document
                    </Link>
                    {document.status === "published" && (
                      <Link
                        className="text-[var(--accent-fg)] hover:underline"
                        href={`/projects/${workspace.project.slug}/documentation/${document.slug}`}
                      >
                        Reader view
                      </Link>
                    )}
                  </div>
                </Card>
              </li>
            ))}
          </ul>
        )}
      </section>
    </PageShell>
  );
}
