import type { Metadata } from "next";
import { z } from "zod";
import {
  MembershipInvitationForm,
  MembershipRequestReview,
  RevokeMembershipInvitation,
} from "@/app/admin/memberships/membership-forms";
import {
  ManagedMembershipStatusControl,
  MembershipLifecycleSettingsForm,
  MembershipRenewalReview,
} from "@/app/admin/memberships/membership-lifecycle-forms";
import { AdminPageShell } from "@/components/layout/admin-page-shell";
import { Alert } from "@/components/ui/alert";
import { StatusBadge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { requireMembershipManager } from "@/lib/auth/require-membership-manager";

export const metadata: Metadata = {
  title: "Membership management",
  robots: { index: false, follow: false },
};

export const instant = false;

const membershipRequestSchema = z.object({
  membership_id: z.string().uuid(),
  user_id: z.string().uuid(),
  email: z.string(),
  display_name: z.string().nullable(),
  created_at: z.string(),
});

const invitationSchema = z.object({
  invitation_id: z.string().uuid(),
  email: z.string(),
  status: z.enum(["pending", "accepted", "expired", "revoked"]),
  created_at: z.string(),
  expires_at: z.string(),
  accepted_at: z.string().nullable(),
});

const managedMembershipSchema = z.object({
  membership_id: z.string().uuid(),
  user_id: z.string().uuid(),
  email: z.string(),
  display_name: z.string().nullable(),
  status: z.string(),
  started_at: z.string().nullable(),
  expires_at: z.string().nullable(),
  grace_until: z.string().nullable(),
  created_at: z.string(),
});

const renewalRequestSchema = z.object({
  request_id: z.string().uuid(),
  membership_id: z.string().uuid(),
  user_id: z.string().uuid(),
  email: z.string(),
  display_name: z.string().nullable(),
  member_message: z.string(),
  status: z.string(),
  current_status: z.string(),
  current_expires_at: z.string().nullable(),
  requested_at: z.string(),
});

const lifecycleSettingsSchema = z.object({
  grace_period_days: z.number().int(),
  expiry_reminder_days: z.array(z.number().int()),
  updated_at: z.string(),
});

type MembershipPageProps = {
  searchParams: Promise<{ updated?: string }>;
};

function formatDate(value: string): string {
  return new Date(value).toLocaleDateString("en", {
    dateStyle: "medium",
    timeZone: "UTC",
  });
}

function formatLastActiveDay(value: string): string {
  const date = new Date(value);
  date.setUTCDate(date.getUTCDate() - 1);
  return date.toLocaleDateString("en", { dateStyle: "medium", timeZone: "UTC" });
}

export default async function MembershipManagementPage({ searchParams }: MembershipPageProps) {
  const [supabase, { updated }] = await Promise.all([
    requireMembershipManager(),
    searchParams,
  ]);
  const [
    requestsResult,
    invitationsResult,
    membershipsResult,
    renewalRequestsResult,
    lifecycleSettingsResult,
  ] = await Promise.all([
    supabase.rpc("list_membership_requests"),
    supabase.rpc("list_membership_invitations"),
    supabase.rpc("list_managed_memberships"),
    supabase.rpc("list_membership_renewal_requests"),
    supabase.rpc("get_membership_lifecycle_settings"),
  ]);

  const results = [
    ["membership requests", requestsResult],
    ["membership invitations", invitationsResult],
    ["memberships", membershipsResult],
    ["membership renewal requests", renewalRequestsResult],
    ["membership lifecycle settings", lifecycleSettingsResult],
  ] as const;
  for (const [label, result] of results) {
    if (result.error) {
      throw new Error(`Unable to load ${label}: ${result.error.message}`);
    }
  }

  const requests = z.array(membershipRequestSchema).parse(requestsResult.data ?? []);
  const invitations = z.array(invitationSchema).parse(invitationsResult.data ?? []);
  const memberships = z.array(managedMembershipSchema).parse(membershipsResult.data ?? []);
  const renewalRequests = z.array(renewalRequestSchema).parse(renewalRequestsResult.data ?? []);
  const lifecycleSettings = z.array(lifecycleSettingsSchema).parse(lifecycleSettingsResult.data ?? [])[0] ?? null;
  const updateMessage = {
    approved: "Membership request approved.",
    rejected: "Membership request declined.",
    revoked: "Invitation revoked.",
    "renewal-reviewed": "Membership renewal reviewed.",
  }[updated ?? ""];

  return (
    <AdminPageShell
      description="Invite people by email, review accepted invitations, and choose each member's expiry date according to club policy. Invitations expire after seven days; membership duration is set individually during approval."
      maxWidth="5xl"
      title="Membership management"
    >
      {updateMessage && (
        <Alert className="mt-6" variant="success">
          {updateMessage}
        </Alert>
      )}

      <Card className="mt-8 p-5 sm:p-6">
        <h2 className="text-xl font-semibold">Expiry and grace policy</h2>
        <p className="mt-2 text-sm leading-6 text-[var(--muted)]">
          Set the club-approved grace period and reminder days. No automatic expiry actions run until this policy is saved.
          Memberships keep their individually approved last-active dates.
        </p>
        <MembershipLifecycleSettingsForm
          expiryReminderDays={lifecycleSettings?.expiry_reminder_days ?? []}
          gracePeriodDays={lifecycleSettings?.grace_period_days ?? null}
        />
      </Card>

      <Card className="mt-8 p-5 sm:p-6">
        <h2 className="text-xl font-semibold">Invite a member</h2>
        <p className="mt-2 text-sm text-[var(--muted)]">
          The invitation link is emailed using the configured Resend account. The token is stored only as a hash.
        </p>
        <MembershipInvitationForm />
      </Card>

      <section className="mt-8">
        <h2 className="text-xl font-semibold">Renewals awaiting review</h2>
        {renewalRequests.length === 0 ? (
          <p className="mt-3 text-sm text-[var(--muted)]">There are no renewal requests to review.</p>
        ) : (
          <ul className="mt-4 space-y-4">
            {renewalRequests.map((request) => (
              <li key={request.request_id}>
                <Card className="p-5">
                  <p className="font-semibold">{request.display_name || request.email || "Club member"}</p>
                  <p className="mt-1 text-sm text-[var(--muted)]">{request.email}</p>
                  <p className="mt-1 text-xs text-[var(--muted)]">
                    {request.current_status.replaceAll("_", " ")}
                    {request.current_expires_at
                      ? ` · Last active ${formatLastActiveDay(request.current_expires_at)}`
                      : ""}
                    {` · Requested ${formatDate(request.requested_at)}`}
                  </p>
                  {request.member_message && (
                    <p className="mt-3 whitespace-pre-wrap text-sm leading-6">{request.member_message}</p>
                  )}
                  <MembershipRenewalReview requestId={request.request_id} />
                </Card>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="mt-8">
        <h2 className="text-xl font-semibold">Current and former members</h2>
        {memberships.length === 0 ? (
          <p className="mt-3 text-sm text-[var(--muted)]">No membership records are available.</p>
        ) : (
          <>
            <ul className="mt-4 space-y-3 md:hidden">
              {memberships.map((membership) => (
                <li key={membership.membership_id}>
                  <Card className="p-4">
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <p className="font-medium">{membership.display_name || membership.email || "Club member"}</p>
                        <p className="mt-1 text-xs text-[var(--muted)]">{membership.email}</p>
                      </div>
                      <StatusBadge
                        className="capitalize"
                        tone={membership.status === "active" ? "success" : membership.status === "suspended" || membership.status === "revoked" ? "danger" : "muted"}
                      >
                        {membership.status.replaceAll("_", " ")}
                      </StatusBadge>
                    </div>
                    <p className="mt-3 text-xs text-[var(--muted)]">
                      Last active: {membership.expires_at ? formatLastActiveDay(membership.expires_at) : "Not set"}
                      {membership.grace_until ? ` · Grace ends ${formatDate(membership.grace_until)}` : ""}
                    </p>
                    <div className="mt-3">
                      {["active", "expired", "suspended"].includes(membership.status)
                        ? <ManagedMembershipStatusControl
                            currentStatus={membership.status}
                            membershipId={membership.membership_id}
                          />
                        : <span className="text-xs text-[var(--muted)]">No action available</span>}
                    </div>
                  </Card>
                </li>
              ))}
            </ul>

            <div className="mt-4 hidden overflow-x-auto rounded-xl border border-[var(--border)] md:block">
              <table className="w-full min-w-[52rem] text-left text-sm">
                <thead className="sticky top-0 bg-[var(--surface)] text-xs uppercase tracking-wide text-[var(--muted)]">
                  <tr>
                    <th className="px-4 py-3 font-medium">Member</th>
                    <th className="px-4 py-3 font-medium">Status</th>
                    <th className="px-4 py-3 font-medium">Last active through</th>
                    <th className="px-4 py-3 font-medium">Membership action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border)]">
                  {memberships.map((membership) => (
                    <tr className="bg-[var(--background)]" key={membership.membership_id}>
                      <td className="px-4 py-3">
                        <p className="font-medium">{membership.display_name || membership.email || "Club member"}</p>
                        <p className="mt-1 text-xs text-[var(--muted)]">{membership.email}</p>
                      </td>
                      <td className="px-4 py-3">
                        <StatusBadge
                          className="capitalize"
                          tone={membership.status === "active" ? "success" : membership.status === "suspended" || membership.status === "revoked" ? "danger" : "muted"}
                        >
                          {membership.status.replaceAll("_", " ")}
                        </StatusBadge>
                      </td>
                      <td className="px-4 py-3">
                        {membership.expires_at ? formatLastActiveDay(membership.expires_at) : "Not set"}
                        {membership.grace_until && (
                          <span className="mt-1 block text-xs text-[var(--muted)]">
                            Grace ends {formatDate(membership.grace_until)}
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        {["active", "expired", "suspended"].includes(membership.status)
                          ? <ManagedMembershipStatusControl
                              currentStatus={membership.status}
                              membershipId={membership.membership_id}
                            />
                          : <span className="text-[var(--muted)]">No action available</span>}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
      </section>

      <section className="mt-8">
        <h2 className="text-xl font-semibold">Requests awaiting review</h2>
        {requests.length === 0 ? (
          <p className="mt-3 text-sm text-[var(--muted)]">There are no membership requests to review.</p>
        ) : (
          <ul className="mt-4 space-y-4">
            {requests.map((request) => (
              <li key={request.membership_id}>
                <Card className="p-5">
                  <p className="font-semibold">{request.display_name || request.email || "Club member"}</p>
                  <p className="mt-1 text-sm text-[var(--muted)]">{request.email}</p>
                  <p className="mt-1 text-xs text-[var(--muted)]">Requested {formatDate(request.created_at)}</p>
                  <MembershipRequestReview membershipId={request.membership_id} />
                </Card>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="mt-8">
        <h2 className="text-xl font-semibold">Recent invitations</h2>
        {invitations.length === 0 ? (
          <p className="mt-3 text-sm text-[var(--muted)]">No invitations have been sent yet.</p>
        ) : (
          <>
            <ul className="mt-4 space-y-3 md:hidden">
              {invitations.map((invitation) => (
                <li key={invitation.invitation_id}>
                  <Card className="p-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="font-medium">{invitation.email}</p>
                      <StatusBadge
                        className="capitalize"
                        tone={invitation.status === "accepted" ? "success" : invitation.status === "pending" ? "warning" : "muted"}
                      >
                        {invitation.status}
                      </StatusBadge>
                    </div>
                    <p className="mt-2 text-xs text-[var(--muted)]">
                      Sent {formatDate(invitation.created_at)} · Expires {formatDate(invitation.expires_at)}
                    </p>
                    <div className="mt-3">
                      {invitation.status === "pending"
                        ? <RevokeMembershipInvitation invitationId={invitation.invitation_id} />
                        : invitation.accepted_at
                          ? <span className="text-xs text-[var(--muted)]">Accepted {formatDate(invitation.accepted_at)}</span>
                          : null}
                    </div>
                  </Card>
                </li>
              ))}
            </ul>

            <div className="mt-4 hidden overflow-x-auto rounded-xl border border-[var(--border)] md:block">
              <table className="w-full min-w-[38rem] text-left text-sm">
                <thead className="sticky top-0 bg-[var(--surface)] text-xs uppercase tracking-wide text-[var(--muted)]">
                  <tr>
                    <th className="px-4 py-3 font-medium">Email</th>
                    <th className="px-4 py-3 font-medium">Status</th>
                    <th className="px-4 py-3 font-medium">Sent</th>
                    <th className="px-4 py-3 font-medium">Expires</th>
                    <th className="px-4 py-3 font-medium">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border)]">
                  {invitations.map((invitation) => (
                    <tr className="bg-[var(--background)]" key={invitation.invitation_id}>
                      <td className="px-4 py-3">{invitation.email}</td>
                      <td className="px-4 py-3">
                        <StatusBadge
                          className="capitalize"
                          tone={invitation.status === "accepted" ? "success" : invitation.status === "pending" ? "warning" : "muted"}
                        >
                          {invitation.status}
                        </StatusBadge>
                      </td>
                      <td className="px-4 py-3">{formatDate(invitation.created_at)}</td>
                      <td className="px-4 py-3">{formatDate(invitation.expires_at)}</td>
                      <td className="px-4 py-3">
                        {invitation.status === "pending"
                          ? <RevokeMembershipInvitation invitationId={invitation.invitation_id} />
                          : invitation.accepted_at
                            ? <span className="text-[var(--muted)]">Accepted {formatDate(invitation.accepted_at)}</span>
                            : <span className="text-[var(--muted)]">—</span>}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
      </section>
    </AdminPageShell>
  );
}
