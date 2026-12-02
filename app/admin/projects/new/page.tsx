import type { Metadata } from "next";
import { ProjectEditor } from "@/app/admin/projects/project-editor";
import { AdminPageShell } from "@/components/layout/admin-page-shell";
import { requireProjectManager } from "@/lib/auth/require-project-manager";

export const metadata: Metadata = {
  title: "Add project",
  robots: { index: false, follow: false },
};

export const instant = false;

export default async function NewProjectPage() {
  await requireProjectManager();

  return (
    <AdminPageShell
      backHref="/admin/projects"
      backLabel="Project management"
      description="Add an approved external project to the catalog. GitHub-owned repository metadata is reserved for synchronization."
      maxWidth="5xl"
      title="Add a project"
    >
      <div className="mt-8">
        <ProjectEditor />
      </div>
    </AdminPageShell>
  );
}
