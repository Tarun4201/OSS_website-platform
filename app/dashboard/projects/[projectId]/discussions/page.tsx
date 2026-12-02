import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { z } from "zod";
import { PageShell } from "@/components/layout/page-shell";
import { Alert } from "@/components/ui/alert";
import { EmptyState } from "@/components/ui/empty-state";
import { requireVerifiedUser } from "@/lib/auth/require-verified-user";
import { getProjectDiscussionData } from "@/lib/project-discussions";

export const metadata: Metadata = {
  title: "Project discussions",
  robots: { index: false, follow: false },
};

export const instant = false;

type ProjectDiscussionsIndexProps = {
  params: Promise<{ projectId: string }>;
};

export default async function ProjectDiscussionsIndex({ params }: ProjectDiscussionsIndexProps) {
  const { projectId } = await params;
  if (!z.string().uuid().safeParse(projectId).success) notFound();

  await requireVerifiedUser();
  const data = await getProjectDiscussionData(projectId);
  if (!data) notFound();
  if (!data.hasAccess) {
    return (
      <PageShell
        backHref="/dashboard/projects"
        backLabel="My projects"
        description="Project team discussion channels."
        eyebrow="Workspace"
        title={`${data.project.title} discussions`}
      >
        <div className="mt-8">
          <EmptyState
            actionHref={`/projects/${data.project.slug}`}
            actionLabel="View public project"
            description="Discussions are available to active project members and authorized project managers."
            title="Project discussion access is limited"
          />
        </div>
      </PageShell>
    );
  }

  const defaultChannel = data.channels.find((channel) => channel.is_default) ?? data.channels[0];
  if (defaultChannel) {
    redirect(`/dashboard/projects/${projectId}/discussions/${defaultChannel.slug}`);
  }

  return (
    <PageShell
      backHref="/dashboard/projects"
      backLabel="My projects"
      description="Project team discussion channels."
      eyebrow="Workspace"
      title={`${data.project.title} discussions`}
    >
      <Alert className="mt-8" variant="warning">
        This project does not have a discussion channel yet. Ask a project lead to create one.
      </Alert>
    </PageShell>
  );
}
