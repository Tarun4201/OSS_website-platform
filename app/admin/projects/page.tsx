import type { Metadata } from "next";
import Link from "next/link";
import { Plus } from "lucide-react";
import { z } from "zod";
import { AdminPageShell } from "@/components/layout/admin-page-shell";
import { Badge, StatusBadge } from "@/components/ui/badge";
import { buttonClasses } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { requireProjectManager } from "@/lib/auth/require-project-manager";
import { projectCategoryLabel, projectColumns, projectRowSchema, projectStatusLabel } from "@/lib/projects";

export const metadata: Metadata = {
  title: "Project management",
  robots: { index: false, follow: false },
};

export const instant = false;

const managedProjectSchema = projectRowSchema.pick({
  id: true,
  slug: true,
  title: true,
  category: true,
  status: true,
  visibility: true,
  source: true,
  updated_at: true,
  featured: true,
});

function projectTone(status: string): "success" | "warning" | "muted" | "accent" | "neutral" {
  switch (status) {
    case "active":
      return "success";
    case "incubating":
      return "accent";
    case "archived":
      return "muted";
    default:
      return "neutral";
  }
}

export default async function AdminProjectsPage() {
  const supabase = await requireProjectManager();
  const { data, error } = await supabase
    .from("projects")
    .select(projectColumns)
    .order("updated_at", { ascending: false });

  if (error) {
    throw new Error(`Unable to load managed projects: ${error.message}`);
  }

  const projects = z.array(managedProjectSchema).parse(data ?? []);

  return (
    <AdminPageShell
      actions={
        <Link className={buttonClasses({ variant: "primary" })} href="/admin/projects/new">
          <Plus aria-hidden="true" className="size-4" /> Add project
        </Link>
      }
      description="Create approved external projects, manage visibility and lifecycle, and feature projects in the public directory."
      title="Project management"
    >
      {projects.length === 0 ? (
        <div className="mt-8">
          <EmptyState
            actionHref="/admin/projects/new"
            actionLabel="Add project"
            description="Add an approved external project here, or configure GitHub synchronization to import organization repositories."
            title="No projects in the catalog"
          />
        </div>
      ) : (
        <>
          <ul className="mt-8 space-y-3 md:hidden">
            {projects.map((project) => (
              <li key={project.id}>
                <Card className="p-4">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <p className="font-semibold">
                        {project.title}
                        {project.featured ? " · Featured" : ""}
                      </p>
                      <p className="mt-1 font-mono text-xs text-[var(--muted)]">
                        {projectCategoryLabel(project.category)} · {project.slug}
                      </p>
                    </div>
                    <StatusBadge tone={projectTone(project.status)}>
                      {projectStatusLabel(project.status)}
                    </StatusBadge>
                  </div>
                  <div className="mt-3 flex flex-wrap gap-2">
                    <Badge tone="muted">{projectCategoryLabel(project.visibility)}</Badge>
                    <Badge tone="muted">
                      {project.source === "github_org" ? "GitHub organization" : "Approved external"}
                    </Badge>
                  </div>
                  <div className="mt-4 flex items-center justify-between border-t border-[var(--border)] pt-3 text-xs text-[var(--muted)]">
                    <time dateTime={project.updated_at}>
                      Updated {new Intl.DateTimeFormat("en", { dateStyle: "medium" }).format(new Date(project.updated_at))}
                    </time>
                    <Link className="text-sm font-semibold text-[var(--accent-fg)] hover:underline" href={`/admin/projects/${project.id}`}>
                      Edit <span className="sr-only">{project.title}</span>
                    </Link>
                  </div>
                </Card>
              </li>
            ))}
          </ul>

          <div className="mt-8 hidden overflow-x-auto rounded-xl border border-[var(--border)] md:block">
            <table className="w-full min-w-[46rem] border-collapse text-left text-sm">
              <thead className="sticky top-0 bg-[var(--surface)] text-xs uppercase tracking-wide text-[var(--muted)]">
                <tr>
                  <th className="px-4 py-3 font-medium">Project</th>
                  <th className="px-4 py-3 font-medium">Status</th>
                  <th className="px-4 py-3 font-medium">Visibility</th>
                  <th className="px-4 py-3 font-medium">Source</th>
                  <th className="px-4 py-3 font-medium">Updated</th>
                  <th className="px-4 py-3"><span className="sr-only">Actions</span></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border)]">
                {projects.map((project) => (
                  <tr className="bg-[var(--background)] transition-colors hover:bg-[var(--surface)]/50" key={project.id}>
                    <td className="px-4 py-4">
                      <p className="font-semibold">
                        {project.title}
                        {project.featured ? <Badge className="ml-2" tone="accent">Featured</Badge> : null}
                      </p>
                      <p className="mt-1 font-mono text-xs text-[var(--muted)]">{projectCategoryLabel(project.category)} · {project.slug}</p>
                    </td>
                    <td className="px-4 py-4">
                      <StatusBadge tone={projectTone(project.status)}>
                        {projectStatusLabel(project.status)}
                      </StatusBadge>
                    </td>
                    <td className="px-4 py-4">{projectCategoryLabel(project.visibility)}</td>
                    <td className="px-4 py-4">{project.source === "github_org" ? "GitHub organization" : "Approved external"}</td>
                    <td className="px-4 py-4 text-[var(--muted)]">
                      <time dateTime={project.updated_at}>
                        {new Intl.DateTimeFormat("en", { dateStyle: "medium" }).format(new Date(project.updated_at))}
                      </time>
                    </td>
                    <td className="px-4 py-4 text-right">
                      <Link className="font-semibold text-[var(--accent-fg)] hover:underline" href={`/admin/projects/${project.id}`}>
                        Edit <span className="sr-only">{project.title}</span>
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </AdminPageShell>
  );
}
