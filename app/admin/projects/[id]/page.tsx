import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ProjectEditor } from "@/app/admin/projects/project-editor";
import { AdminPageShell } from "@/components/layout/admin-page-shell";
import { Alert } from "@/components/ui/alert";
import { buttonClasses } from "@/components/ui/button";
import { requireProjectManager } from "@/lib/auth/require-project-manager";
import { getProjectById } from "@/lib/projects";

export const metadata: Metadata = {
  title: "Edit project",
  robots: { index: false, follow: false },
};

export const instant = false;

type EditProjectPageProps = {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ saved?: string }>;
};

export default async function EditProjectPage({ params, searchParams }: EditProjectPageProps) {
  await requireProjectManager();
  const [{ id }, { saved }] = await Promise.all([params, searchParams]);
  const project = await getProjectById(id);
  if (!project) notFound();

  return (
    <AdminPageShell
      actions={
        <div className="flex flex-wrap gap-3">
          <Link className={buttonClasses({ size: "sm", variant: "outline" })} href={`/admin/projects/${id}/members`}>
            Manage team
          </Link>
          <Link className={buttonClasses({ size: "sm", variant: "outline" })} href={`/dashboard/projects/${id}/tasks`}>
            Open task board
          </Link>
        </div>
      }
      backHref="/admin/projects"
      backLabel="Project management"
      description="Update catalog metadata. GitHub repository statistics remain controlled by synchronization."
      maxWidth="5xl"
      title="Edit project"
    >
      {saved && (
        <Alert className="mt-6" variant="success">
          Project {saved === "created" ? "created" : "updated"}.
        </Alert>
      )}
      <div className="mt-8">
        <ProjectEditor project={project} />
      </div>
    </AdminPageShell>
  );
}
