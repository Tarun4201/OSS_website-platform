import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { PageShell } from "@/components/layout/page-shell";
import { Alert } from "@/components/ui/alert";
import { StatusBadge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { requireVerifiedUser } from "@/lib/auth/require-verified-user";
import {
  projectProposalStatusLabel,
  type ProjectProposal,
} from "@/lib/project-proposal-schema";
import { getProjectProposalById } from "@/lib/project-proposals";
import { ProjectProposalEditor } from "../proposal-editor";

export const metadata: Metadata = {
  title: "Project proposal",
  robots: { index: false, follow: false },
};

type ProjectProposalPageProps = {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ saved?: string }>;
};

export default async function ProjectProposalPage({ params, searchParams }: ProjectProposalPageProps) {
  await requireVerifiedUser();
  const [{ id }, { saved }] = await Promise.all([params, searchParams]);
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id)) {
    notFound();
  }

  const proposal = await getProjectProposalById(id);
  if (!proposal) notFound();

  return (
    <PageShell
      backHref="/dashboard/projects/proposals"
      backLabel="Back to proposals"
      badge={
        <StatusBadge
          tone={
            proposal.status === "approved"
              ? "success"
              : proposal.status === "rejected"
                ? "danger"
                : proposal.status === "under_review" || proposal.status === "submitted"
                  ? "accent"
                  : "neutral"
          }
        >
          {projectProposalStatusLabel(proposal.status)}
        </StatusBadge>
      }
      description="Review proposal details, status history, or continue editing a saved draft."
      eyebrow="Proposals"
      maxWidth="5xl"
      title={proposal.status === "draft" ? "Edit proposal draft" : proposal.title}
    >
      {saved ? (
        <Alert className="mt-6" variant="success">
          {saved === "submitted" ? "Proposal submitted for review." : "Draft saved."}
        </Alert>
      ) : null}
      {proposal.status === "draft" ? (
        <div className="mt-8">
          <ProjectProposalEditor proposal={proposal} />
        </div>
      ) : (
        <div className="mt-8">
          <ProposalDetails proposal={proposal} />
        </div>
      )}
    </PageShell>
  );
}

function ProposalDetails({ proposal }: { proposal: ProjectProposal }) {
  return (
    <div className="space-y-5">
      {proposal.status === "approved" && (
        <Alert variant="success">
          This proposal created an official project. Project visibility still controls access, and approval does not grant project membership.{" "}
          <Link className="font-semibold underline" href="/projects">
            Browse projects
          </Link>
        </Alert>
      )}
      {proposal.status === "rejected" && proposal.review_notes && (
        <Alert title="Review feedback" variant="error">
          <p className="mt-1 whitespace-pre-line">{proposal.review_notes}</p>
        </Alert>
      )}
      <Card className="grid gap-5 sm:grid-cols-2">
        <Detail label="Short description" value={proposal.short_description} />
        <Detail label="Domain" value={proposal.domain} />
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
      </Card>
      {proposal.status === "under_review" && proposal.reviewed_at && (
        <p className="font-mono text-xs text-muted">
          Review started{" "}
          <time dateTime={proposal.reviewed_at}>
            {new Intl.DateTimeFormat("en", { dateStyle: "medium" }).format(new Date(proposal.reviewed_at))}
          </time>
          .
        </p>
      )}
    </div>
  );
}

function Detail({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <h2 className="text-sm font-semibold">{label}</h2>
      <p className="mt-1 whitespace-pre-line text-sm leading-6 text-muted">{value || "Not provided"}</p>
    </div>
  );
}

function UrlDetail({ label, url }: { label: string; url: string }) {
  return (
    <div>
      <h2 className="text-sm font-semibold">{label}</h2>
      <a className="mt-1 block break-all text-sm text-accent-fg hover:underline" href={url} rel="noreferrer" target="_blank">
        {url}
      </a>
    </div>
  );
}
