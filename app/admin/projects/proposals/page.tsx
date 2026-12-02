import type { Metadata } from "next";
import Link from "next/link";
import { AdminPageShell } from "@/components/layout/admin-page-shell";
import { Alert } from "@/components/ui/alert";
import { Badge, StatusBadge } from "@/components/ui/badge";
import { buttonClasses } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { requireProjectManager } from "@/lib/auth/require-project-manager";
import { projectProposalStatusLabel } from "@/lib/project-proposal-schema";
import { listProjectProposals } from "@/lib/project-proposals";

export const metadata: Metadata = {
  title: "Project proposals",
  robots: { index: false, follow: false },
};

export const instant = false;

type AdminProjectProposalsPageProps = {
  searchParams: Promise<{ updated?: string }>;
};

export default async function AdminProjectProposalsPage({ searchParams }: AdminProjectProposalsPageProps) {
  await requireProjectManager();
  const [{ updated }, proposals] = await Promise.all([
    searchParams,
    listProjectProposals(["submitted", "under_review"]),
  ]);

  return (
    <AdminPageShell
      description="Review proposals before they become official projects. Approval creates a project listing but does not assign members or repository permissions."
      title="Project proposals"
    >
      {updated && (
        <Alert className="mt-6" variant="success">
          Proposal {updated === "rejected" ? "rejected" : "moved into review"}.
        </Alert>
      )}

      {proposals.length === 0 ? (
        <div className="mt-8">
          <EmptyState
            description="Submitted proposals will appear here."
            title="No proposals awaiting review"
          />
        </div>
      ) : (
        <ul className="mt-8 divide-y divide-[var(--border)] overflow-hidden rounded-xl border border-[var(--border)]">
          {proposals.map((proposal) => (
            <li className="flex flex-wrap items-center justify-between gap-4 bg-[var(--surface)] px-5 py-4" key={proposal.id}>
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="font-semibold">{proposal.title}</h2>
                  <StatusBadge tone={proposal.status === "under_review" ? "accent" : "warning"}>
                    {projectProposalStatusLabel(proposal.status)}
                  </StatusBadge>
                  <Badge tone="muted">{proposal.domain}</Badge>
                </div>
                <p className="mt-1 text-xs text-[var(--muted)]">
                  Submitted{" "}
                  <time dateTime={proposal.created_at}>
                    {new Intl.DateTimeFormat("en", { dateStyle: "medium" }).format(new Date(proposal.created_at))}
                  </time>
                </p>
              </div>
              <Link className={buttonClasses({ size: "sm", variant: "outline" })} href={`/admin/projects/proposals/${proposal.id}`}>
                Review <span className="sr-only">{proposal.title}</span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </AdminPageShell>
  );
}
