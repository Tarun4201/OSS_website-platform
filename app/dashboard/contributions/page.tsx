import type { Metadata } from "next";
import Link from "next/link";
import { PageShell } from "@/components/layout/page-shell";
import { Alert } from "@/components/ui/alert";
import { StatusBadge } from "@/components/ui/badge";
import { buttonClasses } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { requireVerifiedUser } from "@/lib/auth/require-verified-user";
import {
  contributionRequestStatusLabel,
  type ContributionRequestHistory,
} from "@/lib/contribution-schema";
import { listContributionRequestHistory, listContributionRequests } from "@/lib/contributions";
import { RequestWithdrawalForm } from "./request-withdrawal-form";

export const metadata: Metadata = {
  title: "My contribution requests",
  robots: { index: false, follow: false },
};

export const instant = false;

type DashboardContributionsPageProps = {
  searchParams: Promise<{ updated?: string }>;
};

export default async function DashboardContributionsPage({ searchParams }: DashboardContributionsPageProps) {
  await requireVerifiedUser();
  const [{ updated }, requests] = await Promise.all([
    searchParams,
    listContributionRequests(),
  ]);
  const histories = await listContributionRequestHistory(requests.map((request) => request.id));

  return (
    <PageShell
      actions={
        <>
          <Link className={buttonClasses({ variant: "outline", size: "sm" })} href="/dashboard/contributions/review">
            Review queue
          </Link>
          <Link className={buttonClasses({ variant: "primary", size: "sm" })} href="/contribute">
            Find open issues
          </Link>
        </>
      }
      backHref="/dashboard"
      backLabel="Back to dashboard"
      description="Track review decisions and status history. Approved requests still need a manual GitHub assignment."
      eyebrow="Contributions"
      maxWidth="5xl"
      title="My contribution requests"
    >
      {updated ? (
        <Alert className="mt-6" variant="success">
          {updated === "submitted" ? "Contribution request submitted." : "Contribution request withdrawn."}
        </Alert>
      ) : null}

      {requests.length === 0 ? (
        <EmptyState
          actionHref="/contribute"
          actionLabel="Browse open issues"
          className="mt-8"
          description="Explore open issues and request one that interests you."
          title="No contribution requests yet"
        />
      ) : (
        <ul className="mt-8 space-y-4">
          {requests.map((request) => (
            <li key={request.id}>
              <Card>
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <p className="font-mono text-xs text-muted">
                      {request.project_title} · {request.repository_full_name} · #{request.issue_number}
                    </p>
                    <h2 className="mt-1.5 text-lg font-semibold">
                      <a className="transition-colors hover:text-accent-fg" href={request.issue_url} rel="noreferrer" target="_blank">
                        {request.issue_title}
                      </a>
                    </h2>
                  </div>
                  <StatusBadge
                    tone={
                      request.status === "approved"
                        ? "success"
                        : request.status === "rejected"
                          ? "danger"
                          : request.status === "under_review"
                            ? "accent"
                            : "neutral"
                    }
                  >
                    {contributionRequestStatusLabel(request.status)}
                  </StatusBadge>
                </div>
                <p className="mt-3 text-sm text-muted">
                  Requested as <span className="font-medium text-foreground">@{request.github_username}</span>
                  {" · "}Submitted <time dateTime={request.submitted_at}>{formatDate(request.submitted_at)}</time>
                </p>
                {request.request_message && (
                  <p className="mt-3 whitespace-pre-line text-sm leading-6">{request.request_message}</p>
                )}
                {request.review_notes && (
                  <section className="mt-4 rounded-xl border border-border bg-background p-4">
                    <h3 className="text-sm font-semibold">Review feedback</h3>
                    <p className="mt-1 whitespace-pre-line text-sm leading-6 text-muted">{request.review_notes}</p>
                  </section>
                )}
                <RequestHistory history={histories.get(request.id) ?? []} requesterId={request.requester_id} />
                {["submitted", "under_review"].includes(request.status) && (
                  <RequestWithdrawalForm requestId={request.id} />
                )}
              </Card>
            </li>
          ))}
        </ul>
      )}
    </PageShell>
  );
}

function RequestHistory({
  history,
  requesterId,
}: {
  history: ContributionRequestHistory[];
  requesterId: string;
}) {
  return (
    <details className="mt-4 border-t border-border pt-3">
      <summary className="cursor-pointer text-sm font-semibold">Status history ({history.length})</summary>
      <ol className="mt-3 space-y-3">
        {history.map((entry) => (
          <li className="border-l-2 border-border pl-3" key={entry.id}>
            <p className="text-sm">
              {entry.from_status
                ? `${contributionRequestStatusLabel(entry.from_status)} to ${contributionRequestStatusLabel(entry.to_status)}`
                : contributionRequestStatusLabel(entry.to_status)}
              <span className="text-muted"> · {entry.actor_id === requesterId ? "You" : entry.actor_id ? "Maintainer" : "Former account"}</span>
            </p>
            <time className="font-mono text-xs text-muted" dateTime={entry.changed_at}>{formatDate(entry.changed_at)}</time>
            {entry.note && <p className="mt-1 whitespace-pre-line text-sm text-muted">{entry.note}</p>}
          </li>
        ))}
      </ol>
    </details>
  );
}

function formatDate(value: string) {
  return new Intl.DateTimeFormat("en", { dateStyle: "medium", timeStyle: "short" }).format(new Date(value));
}
