import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { AdminPageShell } from "@/components/layout/admin-page-shell";
import { Alert } from "@/components/ui/alert";
import { Badge, StatusBadge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { requireProjectManager } from "@/lib/auth/require-project-manager";
import {
  projectProposalStatusLabel,
  type ProjectProposal,
} from "@/lib/project-proposal-schema";
import { getProjectProposalById } from "@/lib/project-proposals";
import { ProposalReview } from "../proposal-review";

export const metadata: Metadata = {
  title: "Review project proposal",
  robots: { index: false, follow: false },
};

export const instant = false;

type AdminProposalDetailPageProps = {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ updated?: string }>;
};

export default async function AdminProposalDetailPage({ params, searchParams }: AdminProposalDetailPageProps) {
  await requireProjectManager();
  const [{ id }, { updated }] = await Promise.all([params, searchParams]);
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id)) {
    notFound();
  }

  const proposal = await getProjectProposalById(id);
  if (!proposal) notFound();

  return (
    <AdminPageShell
      backHref="/admin/projects/proposals"
      backLabel="Project proposals"
      badge={
        <div className="flex flex-wrap gap-2">
          <StatusBadge tone={proposal.status === "approved" ? "success" : proposal.status === "rejected" ? "danger" : "accent"}>
            {projectProposalStatusLabel(proposal.status)}
          </StatusBadge>
          <Badge tone="muted">{proposal.domain}</Badge>
        </div>
      }
      description="Review proposal details and record an approval or rejection decision."
      maxWidth="5xl"
      title={proposal.title}
    >
      {updated === "review" && (
        <Alert className="mt-6" variant="info">
          Proposal moved into review.
        </Alert>
      )}

      <div className="mt-8">
        <ProposalDetails proposal={proposal} />
      </div>

      <div className="mt-8">
        <ProposalReview proposalId={proposal.id} status={proposal.status} />
      </div>
    </AdminPageShell>
  );
}

function ProposalDetails({ proposal }: { proposal: ProjectProposal }) {
  return (
    <div className="space-y-5">
      {proposal.review_notes && (
        <Alert title="Reviewer notes" variant="info">
          <p className="whitespace-pre-line">{proposal.review_notes}</p>
        </Alert>
      )}
      <Card className="grid gap-5 p-5 sm:grid-cols-2 sm:p-6">
        <Detail label="Short description" value={proposal.short_description} />
        <Detail label="Problem statement" value={proposal.problem_statement} />
        <Detail label="Proposed solution" value={proposal.proposed_solution} />
        <Detail label="Objectives" value={proposal.objectives.join("\n")} />
        <Detail label="Expected outcomes" value={proposal.expected_outcomes} />
        <Detail label="Technology stack" value={proposal.technologies.join(", ")} />
        <Detail label="Timeline" value={proposal.timeline} />
        <Detail label="Milestones" value={proposal.milestones.join("\n")} />
        <Detail label="Required skills" value={proposal.required_skills.join("\n")} />
        <Detail label="Proposed team" value={proposal.proposed_team.join("\n")} />
        <Detail label="Proposed project lead" value={proposal.proposed_project_lead ?? "Not specified"} />
        <Detail label="Visibility" value={proposal.visibility} />
        <Detail label="Submission rationale" value={proposal.submission_rationale} />
        {proposal.repository_url && <UrlDetail label="Repository" url={proposal.repository_url} />}
        {proposal.supporting_documentation_url && <UrlDetail label="Supporting documentation" url={proposal.supporting_documentation_url} />}
        <Detail label="Proposer account" value={proposal.proposer_id} />
      </Card>
    </div>
  );
}

function Detail({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <h2 className="text-sm font-semibold">{label}</h2>
      <p className="mt-1 whitespace-pre-line text-sm leading-6 text-[var(--muted)]">{value || "Not provided"}</p>
    </div>
  );
}

function UrlDetail({ label, url }: { label: string; url: string }) {
  return (
    <div>
      <h2 className="text-sm font-semibold">{label}</h2>
      <a className="mt-1 block break-all text-sm text-[var(--accent-fg)] hover:underline" href={url} rel="noreferrer" target="_blank">{url}</a>
    </div>
  );
}
