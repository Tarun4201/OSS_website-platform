import type { Metadata } from "next";
import Link from "next/link";
import { z } from "zod";
import { AdminPageShell } from "@/components/layout/admin-page-shell";
import { Badge, StatusBadge } from "@/components/ui/badge";
import { buttonClasses } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { requireUsersGovernanceReader } from "@/lib/auth/require-governance";
import { adminUserRowSchema } from "@/lib/governance-schema";

export const metadata: Metadata = {
  title: "User administration",
  robots: { index: false, follow: false },
};

export const instant = false;

function formatDate(value: string): string {
  return new Intl.DateTimeFormat("en", {
    dateStyle: "medium",
    timeZone: "UTC",
  }).format(new Date(value));
}

export default async function AdminUsersPage() {
  const supabase = await requireUsersGovernanceReader();
  const { data, error } = await supabase.rpc("list_admin_users");
  if (error) {
    throw new Error(`Unable to load platform accounts: ${error.message}`);
  }

  const users = z.array(adminUserRowSchema).parse(data ?? []);

  return (
    <AdminPageShell
      actions={
        <div className="flex flex-wrap gap-3">
          <Link className={buttonClasses({ size: "sm", variant: "outline" })} href="/admin/roles">
            Leadership & roles
          </Link>
          <Link className={buttonClasses({ size: "sm", variant: "outline" })} href="/admin/permissions">
            Permission overrides
          </Link>
        </div>
      }
      description="Review registered accounts, verification status, official memberships, leadership designations, and individual permission overrides."
      title="User administration"
    >
      <p className="mt-6 text-sm text-[var(--muted)]">
        Showing {users.length} account{users.length === 1 ? "" : "s"}.
      </p>

      {users.length === 0 ? (
        <div className="mt-6">
          <EmptyState
            description="Registered member and administrator accounts will appear here."
            title="No user accounts found"
          />
        </div>
      ) : (
        <ul className="mt-6 space-y-4">
          {users.map((user) => (
            <li key={user.user_id}>
              <Card className="p-5">
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div>
                    <h2 className="font-semibold">{user.display_name || user.email || "Registered user"}</h2>
                    {user.email && <p className="mt-1 text-sm text-[var(--muted)]">{user.email}</p>}
                    <p className="mt-1 font-mono text-xs text-[var(--muted)]">{user.user_id}</p>
                  </div>
                  <div className="flex flex-wrap gap-2 text-xs">
                    <StatusBadge tone={user.email_verified ? "success" : "muted"}>
                      {user.email_verified ? "Email verified" : "Email unverified"}
                    </StatusBadge>
                    {user.student_verified_at && (
                      <StatusBadge tone="success">
                        SVIT verified
                      </StatusBadge>
                    )}
                    {user.github_username && (
                      <Badge className="font-mono" tone="neutral">
                        @{user.github_username}
                      </Badge>
                    )}
                    <Badge className="capitalize" tone="muted">
                      Membership: {user.membership_status ?? "none"}
                    </Badge>
                  </div>
                </div>

                <div className="mt-4 flex flex-wrap items-center gap-4 border-t border-[var(--border)] pt-3 text-xs text-[var(--muted)]">
                  <span>Joined {formatDate(user.created_at)}</span>
                  <span>
                    Roles: {user.active_roles.length > 0 ? user.active_roles.map((r) => r.role_name).join(", ") : "None"}
                  </span>
                  <span>
                    Overrides: {user.permission_overrides.length > 0
                      ? user.permission_overrides.map((p) => `${p.permission_key} (${p.effect})`).join(", ")
                      : "None"}
                  </span>
                </div>
              </Card>
            </li>
          ))}
        </ul>
      )}
    </AdminPageShell>
  );
}
