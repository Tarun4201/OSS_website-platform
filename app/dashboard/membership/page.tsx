import type { Metadata } from "next";
import { RequestMembershipRenewalForm } from "@/app/dashboard/membership/renewal-form";
import { PageShell } from "@/components/layout/page-shell";
import { StatusBadge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { requireVerifiedUser } from "@/lib/auth/require-verified-user";

export const metadata: Metadata = {
  title: "Membership status",
  robots: { index: false, follow: false },
};

export const instant = false;

function formatDate(value: string | null): string {
  if (!value) {
    return "Not set";
  }
  return new Date(value).toLocaleDateString("en", { dateStyle: "long", timeZone: "UTC" });
}

function statusLabel(status: string): string {
  return status.replaceAll("_", " ");
}

function formatLastActiveDay(value: string | null): string {
  if (!value) {
    return "Not set";
  }
  const date = new Date(value);
  date.setUTCDate(date.getUTCDate() - 1);
  return date.toLocaleDateString("en", { dateStyle: "long", timeZone: "UTC" });
}

function membershipTone(status: string): "success" | "warning" | "danger" | "neutral" {
  if (status === "active") return "success";
  if (status === "pending" || status === "grace_period") return "warning";
  if (status === "suspended" || status === "revoked" || status === "expired") return "danger";
  return "neutral";
}

export default async function DashboardMembershipPage() {
  const supabase = await requireVerifiedUser();
  const { data: userData, error: userError } = await supabase.auth.getUser();
  if (userError) {
    throw userError;
  }
  if (!userData.user) {
    throw new Error("The authenticated user could not be loaded.");
  }

  const { data: membership, error: membershipError } = await supabase
    .from("memberships")
    .select("id, status, started_at, expires_at, grace_until, suspension_reason, created_at")
    .eq("user_id", userData.user.id)
    .maybeSingle();

  if (membershipError) {
    throw new Error(`Unable to load membership status: ${membershipError.message}`);
  }

  const renewalResult = membership
    ? await supabase
      .from("membership_renewal_requests")
      .select("id, status, member_message, reviewer_note, requested_at, reviewed_at, approved_expires_at")
      .eq("membership_id", membership.id)
      .order("requested_at", { ascending: false })
      .limit(1)
      .maybeSingle()
    : { data: null, error: null };
  if (renewalResult.error) {
    throw new Error(`Unable to load membership renewal history: ${renewalResult.error.message}`);
  }

  const historyResult = membership
    ? await supabase
      .from("membership_history")
      .select("previous_status, new_status, changed_at")
      .eq("membership_id", membership.id)
      .order("changed_at", { ascending: false })
    : { data: [], error: null };

  if (historyResult.error) {
    throw new Error(`Unable to load membership history: ${historyResult.error.message}`);
  }

  const canRequestRenewal = membership
    && Boolean(membership.expires_at)
    && (
      membership.status === "active"
      || membership.status === "expired"
      || (membership.status === "suspended" && membership.suspension_reason === "expiry")
    );
  const renewalPending = renewalResult.data?.status === "pending";

  return (
    <PageShell
      backHref="/dashboard"
      backLabel="Back to dashboard"
      description="View your club membership status, renewal requests, and recorded status history."
      eyebrow="Membership"
      maxWidth="5xl"
      title="Membership status"
    >
      <div className="mt-8 space-y-6">
        {!membership ? (
          <EmptyState
            description="Membership is currently invitation-based. Contact an administrator if you need an invitation."
            title="No membership request"
          />
        ) : (
          <>
            <Card>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="text-sm text-muted">Current status</p>
                  <p className="mt-1 text-2xl font-semibold capitalize">{statusLabel(membership.status)}</p>
                </div>
                <StatusBadge className="capitalize" tone={membershipTone(membership.status)}>
                  {statusLabel(membership.status)}
                </StatusBadge>
              </div>
              <dl className="mt-5 grid gap-4 text-sm sm:grid-cols-3">
                <div className="rounded-md border border-border bg-background p-3.5">
                  <dt className="text-xs text-muted">Started</dt>
                  <dd className="mt-1 font-medium">{formatDate(membership.started_at)}</dd>
                </div>
                <div className="rounded-md border border-border bg-background p-3.5">
                  <dt className="text-xs text-muted">Expires</dt>
                  <dd className="mt-1 font-medium">{formatLastActiveDay(membership.expires_at)}</dd>
                </div>
                <div className="rounded-md border border-border bg-background p-3.5">
                  <dt className="text-xs text-muted">Grace period ends</dt>
                  <dd className="mt-1 font-medium">{formatDate(membership.grace_until)}</dd>
                </div>
              </dl>
            </Card>

            {renewalResult.data && (
              <Card>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h2 className="font-semibold">Latest renewal request</h2>
                  <StatusBadge className="capitalize" tone={membershipTone(renewalResult.data.status)}>
                    {statusLabel(renewalResult.data.status)}
                  </StatusBadge>
                </div>
                <p className="mt-2 font-mono text-xs text-muted">
                  Submitted {formatDate(renewalResult.data.requested_at)}
                  {renewalResult.data.approved_expires_at
                    ? ` · Renewed through ${formatLastActiveDay(renewalResult.data.approved_expires_at)}`
                    : ""}
                </p>
                {renewalResult.data.member_message && (
                  <p className="mt-3 whitespace-pre-wrap text-sm leading-6">{renewalResult.data.member_message}</p>
                )}
                {renewalResult.data.reviewer_note && (
                  <p className="mt-3 border-l-2 border-accent pl-3 text-sm leading-6 text-muted">
                    Reviewer: {renewalResult.data.reviewer_note}
                  </p>
                )}
              </Card>
            )}

            {canRequestRenewal && (
              <Card>
                <h2 className="font-semibold">Renew your membership</h2>
                {renewalPending ? (
                  <p className="mt-2 text-sm text-muted">A renewal request is already awaiting review.</p>
                ) : (
                  <>
                    <p className="mt-2 text-sm leading-6 text-muted">
                      Membership administrators will review the request and confirm a new last-active date.
                    </p>
                    <RequestMembershipRenewalForm />
                  </>
                )}
              </Card>
            )}

            <section className="pt-2">
              <h2 className="text-xl font-semibold">Membership history</h2>
              {historyResult.data.length === 0 ? (
                <p className="mt-3 text-sm text-muted">No status changes recorded.</p>
              ) : (
                <ol className="mt-4 space-y-3">
                  {historyResult.data.map((entry, index) => (
                    <li className="rounded-xl border border-border bg-surface p-4" key={`${entry.changed_at}-${index}`}>
                      <p className="font-medium capitalize">
                        {entry.previous_status
                          ? `${statusLabel(entry.previous_status)} → ${statusLabel(entry.new_status)}`
                          : `Membership ${statusLabel(entry.new_status)}`}
                      </p>
                      <p className="mt-1 font-mono text-xs text-muted">{formatDate(entry.changed_at)}</p>
                    </li>
                  ))}
                </ol>
              )}
            </section>
          </>
        )}
      </div>
    </PageShell>
  );
}
