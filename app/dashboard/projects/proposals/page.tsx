import type { Metadata } from "next";
import Link from "next/link";
import { PageShell } from "@/components/layout/page-shell";
import { Alert } from "@/components/ui/alert";
import { StatusBadge } from "@/components/ui/badge";
import { buttonClasses } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { requireVerifiedUser } from "@/lib/auth/require-verified-user";
import { projectProposalStatusLabel } from "@/lib/project-proposal-schema";
import { listProjectProposals } from "@/lib/project-proposals";

export const metadata: Metadata = {
  title: "Project proposals",
  robots: { index: false, follow: false },
};

export const instant = false;

type ProposalListPageProps = {
  searchParams: Promise<{ saved?: string }>;
};

export default async function ProjectProposalsPage({ searchParams }: ProposalListPageProps) {
  await requireVerifiedUser();
  const [{ saved }, proposals] = await Promise.all([
    searchParams,
    listProjectProposals(),
  ]);

  return (
    <PageShell
      actions={
        <Link className={buttonClasses({ variant: "primary", size: "sm" })} href="/dashboard/projects/proposals/new">
          Propose a project
        </Link>
      }
      backHref="/dashboard"
      backLabel="Back to dashboard"
      description="Draft ideas, submit a project for review, and follow its status."
      eyebrow="Proposals"
      maxWidth="5xl"
      title="Project proposals"
    >
      {saved ? (
        <Alert className="mt-6" variant="success">
          Proposal {saved === "submitted" ? "submitted for review" : "saved as a draft"}.
        </Alert>
      ) : null}

      {proposals.length === 0 ? (
        <EmptyState
          actionHref="/dashboard/projects/proposals/new"
          actionLabel="Propose a project"
          className="mt-8"
          description="You can propose a project without being an official club member."
          title="No proposals yet"
        />
      ) : (
        <ul className="mt-8 divide-y divide-border rounded-xl border border-border bg-surface">
          {proposals.map((proposal) => (
            <li
              className="flex flex-wrap items-center justify-between gap-4 px-5 py-4 transition-colors first:rounded-t-xl last:rounded-b-xl hover:bg-surface-elevated"
              key={proposal.id}
            >
              <div>
                <div className="flex flex-wrap items-center gap-2.5">
                  <h2 className="font-semibold text-foreground">{proposal.title}</h2>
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
                </div>
                <p className="mt-1 font-mono text-xs text-muted">
                  Updated{" "}
                  <time dateTime={proposal.updated_at}>
                    {new Intl.DateTimeFormat("en", { dateStyle: "medium" }).format(new Date(proposal.updated_at))}
                  </time>
                </p>
              </div>
              <Link
                className={buttonClasses({ variant: "outline", size: "sm" })}
                href={`/dashboard/projects/proposals/${proposal.id}`}
              >
                {proposal.status === "draft" ? "Continue draft" : "View proposal"}
                <span className="sr-only">: {proposal.title}</span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </PageShell>
  );
}
