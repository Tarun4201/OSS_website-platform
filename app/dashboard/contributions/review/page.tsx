import type { Metadata } from "next";
import { PageShell } from "@/components/layout/page-shell";
import { Alert } from "@/components/ui/alert";
import { StatusBadge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { requireVerifiedUser } from "@/lib/auth/require-verified-user";
import {
  contributionRequestStatusLabel,
  type ContributionRequestHistory,
} from "@/lib/contribution-schema";
import { listContributionRequestHistory, listContributionRequests } from "@/lib/contributions";
import { ContributionReviewForm } from "../review-form";

export const metadata: Metadata = {
  title: "Contribution review queue",
  robots: { index: false, follow: false },
};

export const instant = false;

type ContributionReviewPageProps = {
  searchParams: Promise<{ updated?: string }>;
};

export default async function ContributionReviewPage({ searchParams }: ContributionReviewPageProps) {
  await requireVerifiedUser();
  const [{ updated }, requests] = await Promise.all([
    searchParams,
    listContributionRequests(["submitted", "under_review"]),
  ]);
  const histories = await listContributionRequestHistory(requests.map((request) => request.id));

  return (
    <PageShell
      backHref="/dashboard/contributions"
      backLabel="My contribution requests"
      description="Active project leads and maintainers with MFA, and project managers with MFA, can review requests. GitHub assignments are made manually after approval."
      eyebrow="Maintainer review"
      maxWidth="5xl"
      title="Contribution review queue"
    >
      {updated ? (
        <Alert className="mt-6" variant="success">
          Request {contributionRequestStatusLabelFromQuery(updated)}
        </Alert>
      ) : null}

      {requests.length === 0 ? (
        <EmptyState
          className="mt-8"
          description="Requests for projects you maintain will appear here."
          title="No requests awaiting review"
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
                  <StatusBadge tone={request.status === "under_review" ? "accent" : "neutral"}>
                    {contributionRequestStatusLabel(request.status)}
                  </StatusBadge>
                </div>
                <p className="mt-3 text-sm text-muted">
                  Requester: <span className="font-medium text-foreground">@{request.github_username}</span>
                  <span className="ml-1 text-xs">(self-reported)</span>
                  {" · "}Submitted <time dateTime={request.submitted_at}>{formatDate(request.submitted_at)}</time>
                </p>
                {request.request_message && (
                  <p className="mt-3 whitespace-pre-line text-sm leading-6">{request.request_message}</p>
                )}
                <RequestHistory history={histories.get(request.id) ?? []} requesterId={request.requester_id} />
                <ContributionReviewForm request={request} />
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
              <span className="text-muted"> · {entry.actor_id === requesterId ? "Contributor" : entry.actor_id ? "Maintainer" : "Former account"}</span>
            </p>
            <time className="font-mono text-xs text-muted" dateTime={entry.changed_at}>{formatDate(entry.changed_at)}</time>
            {entry.note && <p className="mt-1 whitespace-pre-line text-sm text-muted">{entry.note}</p>}
          </li>
        ))}
      </ol>
    </details>
  );
}

function contributionRequestStatusLabelFromQuery(status: string) {
  if (status === "under_review") return "moved into review.";
  if (status === "approved") return "approved. Remember to assign the issue manually on GitHub.";
  if (status === "rejected") return "rejected.";
  if (status === "expired") return "expired.";
  return "updated.";
}

function formatDate(value: string) {
  return new Intl.DateTimeFormat("en", { dateStyle: "medium", timeStyle: "short" }).format(new Date(value));
}
