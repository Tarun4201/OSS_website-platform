import type { Metadata } from "next";
import Link from "next/link";
import { z } from "zod";
import { PermissionOverrideForm } from "@/app/admin/governance/governance-forms";
import { AdminPageShell } from "@/components/layout/admin-page-shell";
import { StatusBadge } from "@/components/ui/badge";
import { buttonClasses } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { requirePermissionsManager } from "@/lib/auth/require-governance";
import {
  adminUserRowSchema,
  governancePermissionSchema,
} from "@/lib/governance-schema";

export const metadata: Metadata = {
  title: "Permission overrides",
  robots: { index: false, follow: false },
};

export const instant = false;

export default async function AdminPermissionsPage() {
  const supabase = await requirePermissionsManager();
  const [usersResult, permissionsResult] = await Promise.all([
    supabase.rpc("list_admin_users"),
    supabase.rpc("list_governance_permissions"),
  ]);

  if (usersResult.error) {
    throw new Error(`Unable to load users: ${usersResult.error.message}`);
  }
  if (permissionsResult.error) {
    throw new Error(`Unable to load permissions: ${permissionsResult.error.message}`);
  }

  const users = z.array(adminUserRowSchema).parse(usersResult.data ?? []);
  const permissions = z.array(governancePermissionSchema).parse(permissionsResult.data ?? []);
  const usersWithOverrides = users.filter((user) => user.permission_overrides.length > 0);

  return (
    <AdminPageShell
      actions={
        <div className="flex flex-wrap gap-3">
          <Link className={buttonClasses({ size: "sm", variant: "outline" })} href="/admin/users">
            Users
          </Link>
          <Link className={buttonClasses({ size: "sm", variant: "outline" })} href="/admin/roles">
            Leadership & roles
          </Link>
        </div>
      }
      description="Grant or deny individual permissions without changing an account's leadership designation. Self-modification is blocked and every change is audited."
      title="Permission overrides"
    >
      <Card className="mt-8 p-5 sm:p-6">
        <h2 className="text-xl font-semibold">Set individual permission override</h2>
        <PermissionOverrideForm permissions={permissions} users={users} />
      </Card>

      <Card className="mt-8 p-5 sm:p-6">
        <h2 className="text-xl font-semibold">Active overrides ({usersWithOverrides.length})</h2>
        {usersWithOverrides.length === 0 ? (
          <p className="mt-4 text-sm text-[var(--muted)]">No individual permission overrides are active.</p>
        ) : (
          <ul className="mt-4 space-y-3">
            {usersWithOverrides.map((user) => (
              <li className="rounded-lg border border-[var(--border)] bg-[var(--background)] p-4" key={user.user_id}>
                <p className="font-semibold">{user.display_name || user.email || user.user_id}</p>
                <div className="mt-2 flex flex-wrap gap-2 text-xs">
                  {user.permission_overrides.map((override) => (
                    <StatusBadge
                      className="font-mono"
                      key={override.permission_key}
                      tone={override.effect === "grant" ? "success" : "danger"}
                    >
                      {override.effect}: {override.permission_key}
                    </StatusBadge>
                  ))}
                </div>
              </li>
            ))}
          </ul>
        )}
      </Card>

      <Card className="mt-8 p-5 sm:p-6">
        <h2 className="text-xl font-semibold">Permission catalog ({permissions.length})</h2>
        <dl className="mt-4 grid gap-3 sm:grid-cols-2">
          {permissions.map((permission) => (
            <div className="rounded-lg border border-[var(--border)] bg-[var(--background)] p-3" key={permission.permission_key}>
              <dt className="font-mono text-xs font-semibold text-[var(--accent-fg)]">{permission.permission_key}</dt>
              <dd className="mt-1 text-xs text-[var(--muted)]">{permission.description || "Platform permission"}</dd>
            </div>
          ))}
        </dl>
      </Card>
    </AdminPageShell>
  );
}
