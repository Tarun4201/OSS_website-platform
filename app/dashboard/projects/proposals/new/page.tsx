import type { Metadata } from "next";
import { PageShell } from "@/components/layout/page-shell";
import { ProjectProposalEditor } from "../proposal-editor";

export const metadata: Metadata = {
  title: "Propose a project",
  robots: { index: false, follow: false },
};

export default function NewProjectProposalPage() {
  return (
    <PageShell
      backHref="/dashboard/projects/proposals"
      backLabel="Back to proposals"
      description="Registered users and approved external contributors can submit proposals. A project manager reviews submissions before they become official projects."
      eyebrow="Proposals"
      maxWidth="5xl"
      title="Propose a project"
    >
      <div className="mt-8">
        <ProjectProposalEditor />
      </div>
    </PageShell>
  );
}
