import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { z } from "zod";
import { PageShell } from "@/components/layout/page-shell";
import { MarkdownContent } from "@/components/markdown-content";
import { Alert } from "@/components/ui/alert";
import { Badge, StatusBadge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Field, Textarea } from "@/components/ui/form-controls";
import { requireVerifiedUser } from "@/lib/auth/require-verified-user";
import { getProjectDocumentWorkspace } from "@/lib/project-documentation";
import {
  reviewProjectDocumentAction,
  submitProjectDocumentAction,
  updateProjectDocumentAction,
} from "../actions";
import { ProjectDocumentEditor } from "../document-editor";

export const metadata: Metadata = {
  title: "Project document",
  robots: { index: false, follow: false },
};

export const instant = false;

type ProjectDocumentWorkspacePageProps = {
  params: Promise<{ projectId: string; documentSlug: string }>;
  searchParams: Promise<{
    error?: string | string[];
    reviewed?: string | string[];
    submitted?: string | string[];
    updated?: string | string[];
  }>;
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

function displayDate(value: string): string {
  return new Intl.DateTimeFormat("en", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(value));
}

export default async function ProjectDocumentWorkspacePage({
  params,
  searchParams,
}: ProjectDocumentWorkspacePageProps) {
  const [{ projectId, documentSlug }, query] = await Promise.all([params, searchParams]);
  if (!z.string().uuid().safeParse(projectId).success) notFound();

  await requireVerifiedUser();
  const data = await getProjectDocumentWorkspace(projectId, documentSlug);
  if (!data) notFound();
  const { workspace, document, revisions } = data;
  const projectSlug = workspace.project.slug;
  const archived = workspace.project.status === "archived";
  const manage = workspace.canManage && !archived;

  return (
    <PageShell
      backHref={`/dashboard/projects/${projectId}/documentation`}
      backLabel="Documentation workspace"
      description={`Project documentation for ${workspace.project.title}.`}
      eyebrow="Workspace"
      title={document.title}
    >
      <nav aria-label="Project documentation navigation" className="mt-6 flex flex-wrap gap-4 text-sm font-semibold">
        <Link className="text-[var(--accent-fg)] hover:underline" href={`/dashboard/projects/${projectId}/documentation`}>Documentation workspace</Link>
        <Link className="text-[var(--accent-fg)] hover:underline" href={`/projects/${projectSlug}/documentation`}>Reader view</Link>
        <Link className="text-[var(--accent-fg)] hover:underline" href={`/dashboard/projects/${projectId}/tasks`}>Task workspace</Link>
      </nav>

      {first(query.error) && (
        <Alert className="mt-6" variant="error">
          {first(query.error)}
        </Alert>
      )}
      {first(query.submitted) === "1" && (
        <Alert className="mt-6" variant="success">
          Document submitted for core-team review.
        </Alert>
      )}
      {first(query.updated) === "1" && (
        <Alert className="mt-6" variant="success">
          Changes saved as a draft. Submit the document for review before it is republished.
        </Alert>
      )}
      {first(query.reviewed) === "publish" && (
        <Alert className="mt-6" variant="success">
          Document approved and published.
        </Alert>
      )}
      {first(query.reviewed) === "request_changes" && (
        <Alert className="mt-6" variant="warning">
          Changes requested. The author can update the draft and resubmit it.
        </Alert>
      )}
      {archived && (
        <Alert className="mt-6" variant="info">
          This project is archived. Documentation is read-only.
        </Alert>
      )}

      <Card className="mt-8 p-5 sm:p-8" elevated>
        <header className="flex flex-wrap items-start justify-between gap-4 border-b border-[var(--border)] pb-5">
          <div>
            <Badge tone="muted">
              {document.visibility === "members" ? "Project members" : "Project visibility"}
            </Badge>
            <h2 className="mt-2 text-xl font-semibold">{document.title}</h2>
            {document.summary && (
              <p className="mt-2 max-w-3xl text-sm leading-6 text-[var(--muted)]">{document.summary}</p>
            )}
          </div>
          <StatusBadge tone={statusTone(document.status)}>
            {statusLabel(document.status)}
          </StatusBadge>
        </header>

        {workspace.reviewNotes[document.id] && (workspace.canManage || workspace.canReview) && (
          <Alert className="mt-5" title="Core-team review feedback" variant="warning">
            <p className="whitespace-pre-wrap">{workspace.reviewNotes[document.id]}</p>
          </Alert>
        )}

        <div className="mt-6">
          <MarkdownContent body={document.body_markdown} memberNames={{}} />
        </div>

        {document.published_at && (
          <p className="mt-8 border-t border-[var(--border)] pt-4 text-xs text-[var(--muted)]">
            Published{" "}
            <time dateTime={document.published_at}>{displayDate(document.published_at)}</time>
          </p>
        )}
      </Card>

      {manage && (
        <div className="mt-6 space-y-4">
          <details className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-5">
            <summary className="cursor-pointer font-semibold">Edit document</summary>
            <p className="mt-2 text-sm leading-6 text-[var(--muted)]">
              Saving edits creates a draft and removes the current public version until the revision is reviewed.
            </p>
            <div className="mt-5">
              <ProjectDocumentEditor
                action={updateProjectDocumentAction.bind(null, projectId, document.slug)}
                document={document}
                submitLabel="Save draft"
              />
            </div>
          </details>

          {(document.status === "draft" || document.status === "changes_requested") && (
            <form
              action={submitProjectDocumentAction.bind(null, projectId, document.slug)}
              className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-5"
            >
              <input name="document_id" type="hidden" value={document.id} />
              <h3 className="font-semibold">Submit for core-team review</h3>
              <p className="mt-2 text-sm text-[var(--muted)]">
                Reviewers must approve the document before it becomes visible to its intended audience.
              </p>
              <Button className="mt-4" type="submit" variant="outline">
                Submit for review
              </Button>
            </form>
          )}
        </div>
      )}

      {workspace.canReview && !archived && document.status === "in_review" && (
        <section className="mt-6 rounded-xl border border-[var(--accent-fg)]/40 bg-[var(--surface)] p-5">
          <h2 className="text-lg font-semibold">Core-team review</h2>
          <p className="mt-2 text-sm leading-6 text-[var(--muted)]">
            Publishing makes this document visible according to its project visibility and audience setting.
          </p>
          <form action={reviewProjectDocumentAction.bind(null, projectId, document.slug)} className="mt-4 space-y-4">
            <input name="document_id" type="hidden" value={document.id} />
            <Field
              hint="Required when requesting changes; optional when publishing."
              htmlFor={`review-note-${document.id}`}
              label="Review note"
            >
              <Textarea
                id={`review-note-${document.id}`}
                maxLength={2000}
                name="review_note"
              />
            </Field>
            <div className="flex flex-wrap gap-3">
              <Button name="decision" type="submit" value="publish" variant="primary">
                Approve and publish
              </Button>
              <Button name="decision" type="submit" value="request_changes" variant="outline">
                Request changes
              </Button>
            </div>
          </form>
        </section>
      )}

      {workspace.canManage && revisions.length > 0 && (
        <section aria-labelledby="document-history-title" className="mt-8">
          <h2 className="text-lg font-semibold" id="document-history-title">Revision history</h2>
          <ol className="mt-4 space-y-3">
            {revisions.map((revision) => (
              <li className="rounded-lg border border-[var(--border)] bg-[var(--surface)] p-4" key={revision.id}>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="text-sm font-semibold">
                    Revision {revision.revision_number}: {statusLabel(revision.action)}
                  </h3>
                  <time className="text-xs text-[var(--muted)]" dateTime={revision.changed_at}>
                    {displayDate(revision.changed_at)}
                  </time>
                </div>
                <p className="mt-1 text-sm text-[var(--muted)]">{revision.title}</p>
                <details className="mt-3">
                  <summary className="cursor-pointer text-xs font-semibold text-[var(--muted)]">View saved revision</summary>
                  <div className="mt-3">
                    <MarkdownContent body={revision.body_markdown} memberNames={{}} />
                  </div>
                </details>
              </li>
            ))}
          </ol>
        </section>
      )}
    </PageShell>
  );
}
