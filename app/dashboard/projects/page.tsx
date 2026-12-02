import type { Metadata } from "next";
import Link from "next/link";
import { FolderKanban } from "lucide-react";
import { PageShell } from "@/components/layout/page-shell";
import { Badge, Chip, StatusBadge } from "@/components/ui/badge";
import { buttonClasses } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { requireVerifiedUser } from "@/lib/auth/require-verified-user";
import {
  listMyProjectMemberships,
  projectCategoryLabel,
  projectStatusLabel,
} from "@/lib/projects";

export const metadata: Metadata = {
  title: "My projects",
  robots: { index: false, follow: false },
};

export const instant = false;

export default async function DashboardProjectsPage() {
  await requireVerifiedUser();
  const memberships = await listMyProjectMemberships();

  return (
    <PageShell
      actions={
        <Link className={buttonClasses({ variant: "secondary", size: "sm" })} href="/dashboard/projects/proposals">
          View my proposals
        </Link>
      }
      backHref="/dashboard"
      backLabel="Back to dashboard"
      description="Projects you actively contribute to, with your team role and the latest project status."
      eyebrow="Workspaces"
      title="My projects"
    >
      {memberships.length === 0 ? (
        <EmptyState
          actionHref="/projects"
          actionLabel="Explore projects"
          className="mt-8"
          description="When a project lead adds you to a team, its workspace will appear here. You can explore current projects or track a proposal you have submitted."
          icon={FolderKanban}
          title="No active project memberships"
        />
      ) : (
        <ul className="mt-8 grid gap-4 md:grid-cols-2">
          {memberships.map(({ project, role, joined_at }) => (
            <li key={project.id}>
              <Card className="flex h-full flex-col">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <Badge>{projectCategoryLabel(project.category)}</Badge>
                  <StatusBadge tone={project.status === "active" ? "success" : "neutral"}>
                    {projectStatusLabel(project.status)}
                  </StatusBadge>
                </div>
                <h2 className="mt-3 text-xl font-semibold">{project.title}</h2>
                <p className="mt-2 flex-1 text-sm leading-6 text-muted">{project.summary}</p>
                <p className="mt-4 text-sm text-muted">
                  <span className="font-medium text-foreground">Team role:</span>{" "}
                  {role.replace(/\b\w/g, (letter) => letter.toUpperCase())}
                  <span aria-hidden="true"> · </span>
                  <span className="font-medium text-foreground">Joined:</span>{" "}
                  <time dateTime={joined_at}>
                    {new Intl.DateTimeFormat("en", { dateStyle: "medium" }).format(new Date(joined_at))}
                  </time>
                </p>
                <div className="mt-4 flex flex-wrap gap-1.5">
                  {project.technologies.slice(0, 4).map((technology) => (
                    <Chip key={technology}>{technology}</Chip>
                  ))}
                </div>
                <div className="mt-6 flex flex-wrap gap-2.5 border-t border-border pt-4">
                  <Link
                    className={buttonClasses({ variant: "primary", size: "sm" })}
                    href={`/dashboard/projects/${project.id}/tasks`}
                  >
                    Open workspace
                    <span className="sr-only">: {project.title}</span>
                  </Link>
                  <Link
                    className={buttonClasses({ variant: "outline", size: "sm" })}
                    href={`/projects/${project.slug}`}
                  >
                    Public details
                    <span className="sr-only">: {project.title}</span>
                  </Link>
                  <Link
                    className={buttonClasses({ variant: "outline", size: "sm" })}
                    href={`/dashboard/projects/${project.id}/discussions`}
                  >
                    Discussions
                    <span className="sr-only">: {project.title}</span>
                  </Link>
                  <Link
                    className={buttonClasses({ variant: "outline", size: "sm" })}
                    href={`/dashboard/projects/${project.id}/documentation`}
                  >
                    Documentation
                    <span className="sr-only">: {project.title}</span>
                  </Link>
                </div>
              </Card>
            </li>
          ))}
        </ul>
      )}
    </PageShell>
  );
}
