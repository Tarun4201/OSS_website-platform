import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { z } from "zod";
import { PageShell } from "@/components/layout/page-shell";
import { MarkdownContent } from "@/components/markdown-content";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { Field, Input, Textarea } from "@/components/ui/form-controls";
import { requireVerifiedUser } from "@/lib/auth/require-verified-user";
import { getProjectDiscussionData } from "@/lib/project-discussions";
import {
  createProjectDiscussionChannelAction,
  editProjectDiscussionMessageAction,
  postProjectDiscussionMessageAction,
} from "../actions";
import { DiscussionComposer } from "../discussion-composer";

export const metadata: Metadata = {
  title: "Project discussion channel",
  robots: { index: false, follow: false },
};

export const instant = false;

type ProjectDiscussionPageProps = {
  params: Promise<{ projectId: string; channelSlug: string }>;
  searchParams: Promise<{
    error?: string | string[];
    posted?: string | string[];
    updated?: string | string[];
  }>;
};

function first(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

function displayDate(value: string): string {
  return new Intl.DateTimeFormat("en", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(value));
}

export default async function ProjectDiscussionPage({
  params,
  searchParams,
}: ProjectDiscussionPageProps) {
  const [{ projectId, channelSlug }, query] = await Promise.all([params, searchParams]);
  if (!z.string().uuid().safeParse(projectId).success) notFound();

  await requireVerifiedUser();
  const data = await getProjectDiscussionData(projectId, channelSlug);
  if (!data) notFound();

  const activeChannel = data.channels.find((channel) => channel.slug === channelSlug);
  if (data.hasAccess && !activeChannel) notFound();

  return (
    <PageShell
      backHref="/dashboard/projects"
      backLabel="My projects"
      description="Coordinate with your project team in channels. Messages support Markdown, links, code, and teammate mentions."
      eyebrow="Workspace"
      title={`${data.project.title} discussions`}
    >
      <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
        <Link
          className="text-sm font-semibold text-[var(--accent-fg)] hover:underline"
          href="/dashboard/projects"
        >
          My projects
        </Link>
        <div className="flex flex-wrap gap-4">
          <Link
            className="text-sm font-semibold text-[var(--accent-fg)] hover:underline"
            href={`/dashboard/projects/${projectId}/tasks`}
          >
            Task workspace
          </Link>
          <Link
            className="text-sm font-semibold text-[var(--accent-fg)] hover:underline"
            href={`/projects/${data.project.slug}`}
          >
            Public project details
          </Link>
        </div>
      </div>

      {!data.hasAccess ? (
        <div className="mt-8">
          <EmptyState
            actionHref={`/projects/${data.project.slug}`}
            actionLabel="Public project details"
            description="Discussions are available to active project members and authorized project managers. You can still read the public project information."
            title="Project discussion access is limited"
          />
        </div>
      ) : (
        <div className="mt-8 grid gap-6 lg:grid-cols-[15rem_minmax(0,1fr)]">
          <aside className="space-y-5">
            <nav aria-label="Project discussion channels" className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-4">
              <h2 className="text-sm font-semibold">Channels</h2>
              <ul className="mt-3 space-y-1">
                {data.channels.map((channel) => (
                  <li key={channel.id}>
                    <Link
                      aria-current={channel.slug === channelSlug ? "page" : undefined}
                      className={`block rounded-md px-3 py-2 text-sm transition-colors ${
                        channel.slug === channelSlug
                          ? "bg-[var(--accent-solid)] font-semibold text-white"
                          : "text-[var(--muted)] hover:bg-[var(--background)] hover:text-[var(--foreground)]"
                      }`}
                      href={`/dashboard/projects/${projectId}/discussions/${channel.slug}`}
                    >
                      # {channel.title}
                    </Link>
                  </li>
                ))}
              </ul>
              {data.channels.length === 0 && (
                <p className="mt-3 text-sm text-[var(--muted)]">No discussion channels are available.</p>
              )}
            </nav>

            {data.canManage && data.project.status !== "archived" && (
              <details className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-4">
                <summary className="cursor-pointer text-sm font-semibold">Create a channel</summary>
                <form
                  action={createChannelAction(projectId)}
                  className="mt-4 space-y-3"
                >
                  <Field htmlFor="channel-slug" label="Channel ID" required>
                    <Input
                      className="h-10 font-mono text-sm"
                      id="channel-slug"
                      maxLength={60}
                      name="slug"
                      pattern="[a-z0-9]+(-[a-z0-9]+)*"
                      placeholder="release-planning"
                      required
                    />
                  </Field>
                  <Field htmlFor="channel-title" label="Channel name" required>
                    <Input
                      className="h-10 text-sm"
                      id="channel-title"
                      maxLength={80}
                      name="title"
                      required
                    />
                  </Field>
                  <Field htmlFor="channel-description" label="Description">
                    <Textarea
                      className="min-h-20 text-sm"
                      id="channel-description"
                      maxLength={500}
                      name="description"
                    />
                  </Field>
                  <Button size="sm" type="submit" variant="outline">
                    Create channel
                  </Button>
                </form>
              </details>
            )}
          </aside>

          <section aria-labelledby="discussion-channel-title" className="min-w-0">
            {data.project.status === "archived" && (
              <Alert className="mb-5" variant="info">
                This project is archived. Discussion messages are available as read-only history.
              </Alert>
            )}
            {first(query.error) && (
              <Alert className="mb-5" variant="error">
                {first(query.error)}
              </Alert>
            )}
            {first(query.posted) === "1" && (
              <Alert className="mb-5" variant="success">
                Message posted.
              </Alert>
            )}
            {first(query.updated) === "1" && (
              <Alert className="mb-5" variant="success">
                Message updated.
              </Alert>
            )}

            <Card className="p-5">
              <p className="text-xs font-semibold uppercase tracking-wide text-[var(--muted)]">
                {data.project.status === "archived" ? "Read-only" : "Project channel"}
              </p>
              <h2 className="mt-2 text-xl font-semibold" id="discussion-channel-title">
                # {activeChannel?.title}
              </h2>
              <p className="mt-2 text-sm leading-6 text-[var(--muted)]">
                {activeChannel?.description || "Project team discussion."}
              </p>
            </Card>

            {data.totalPosts > data.posts.length && (
              <Alert className="mt-4" variant="warning">
                Showing the latest {data.posts.length} messages in this channel.
              </Alert>
            )}

            <ol aria-label="Discussion messages" className="mt-5 space-y-4">
              {data.posts.map((post) => {
                const authorName = post.author_id
                  ? data.memberNames[post.author_id] || "Former or private member"
                  : "Former member";
                const postMentions = data.mentions.filter((mention) => mention.post_id === post.id);
                const postHistory = data.history.filter((entry) => entry.post_id === post.id);
                const canEdit = data.project.status !== "archived" && (
                  post.author_id === data.viewerId || data.canManage
                );
                const editAction = editProjectDiscussionMessageAction.bind(null, projectId, channelSlug);

                return (
                  <li id={`post-${post.id}`} key={post.id}>
                    <article className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-5">
                      <header className="flex flex-wrap items-start justify-between gap-3">
                        <div>
                          <h3 className="font-semibold">{authorName}</h3>
                          <time className="mt-1 block text-xs text-[var(--muted)]" dateTime={post.created_at}>
                            {displayDate(post.created_at)}
                          </time>
                        </div>
                        {post.edited_at && (
                          <span className="text-xs text-[var(--muted)]">
                            Edited {displayDate(post.edited_at)}
                          </span>
                        )}
                      </header>
                      <div className="mt-4">
                        <MarkdownContent body={post.body_markdown} memberNames={data.memberNames} />
                      </div>

                      {postMentions.length > 0 && (
                        <p className="mt-4 text-xs text-[var(--muted)]">
                          Mentioned: {postMentions.map((mention) =>
                            data.memberNames[mention.user_id] || "Private profile",
                          ).join(", ")}
                        </p>
                      )}

                      {postHistory.length > 0 && (
                        <details className="mt-4 border-t border-[var(--border)] pt-3">
                          <summary className="cursor-pointer text-xs font-semibold text-[var(--muted)]">
                            Activity ({postHistory.length})
                          </summary>
                          <ul className="mt-2 space-y-1 text-xs text-[var(--muted)]">
                            {postHistory.map((entry) => (
                              <li key={entry.id}>
                                {entry.action === "posted" ? "Posted" : "Edited"} by{" "}
                                {entry.actor_id ? data.memberNames[entry.actor_id] || "Project member" : "Former member"} ·{" "}
                                <time dateTime={entry.changed_at}>{displayDate(entry.changed_at)}</time>
                              </li>
                            ))}
                          </ul>
                        </details>
                      )}

                      {canEdit && (
                        <details className="mt-4 border-t border-[var(--border)] pt-3">
                          <summary className="cursor-pointer text-xs font-semibold text-[var(--muted)]">
                            Edit message
                          </summary>
                          <div className="mt-4">
                            <DiscussionComposer
                              action={editAction}
                              initialBody={post.body_markdown}
                              memberNames={data.memberNames}
                              members={data.members}
                              postId={post.id}
                              submitLabel="Save changes"
                              title="Edit message"
                            />
                          </div>
                        </details>
                      )}
                    </article>
                  </li>
                );
              })}
            </ol>

            {data.posts.length === 0 && (
              <div className="mt-5">
                <EmptyState
                  description="Start the conversation with your project team."
                  title="No messages yet"
                />
              </div>
            )}

            {data.project.status !== "archived" && (
              <Card className="mt-6 p-5">
                <DiscussionComposer
                  action={postAction(projectId, channelSlug)}
                  memberNames={data.memberNames}
                  members={data.members}
                  submitLabel="Post message"
                  title="Write a message"
                />
              </Card>
            )}
          </section>
        </div>
      )}
    </PageShell>
  );
}

function createChannelAction(projectId: string) {
  return createProjectDiscussionChannelAction.bind(null, projectId);
}

function postAction(projectId: string, channelSlug: string) {
  return postProjectDiscussionMessageAction.bind(null, projectId, channelSlug);
}
