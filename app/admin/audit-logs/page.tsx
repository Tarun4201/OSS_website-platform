import type { Metadata } from "next";
import Link from "next/link";
import { z } from "zod";
import { AdminPageShell } from "@/components/layout/admin-page-shell";
import { Button, buttonClasses } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { Input } from "@/components/ui/form-controls";
import { requireAuditReader } from "@/lib/auth/require-governance";
import { auditLogRowSchema } from "@/lib/governance-schema";

export const metadata: Metadata = {
  title: "Audit logs",
  robots: { index: false, follow: false },
};

export const instant = false;

type AuditLogsPageProps = {
  searchParams: Promise<{ action?: string }>;
};

function formatDateTime(value: string): string {
  return new Intl.DateTimeFormat("en", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "UTC",
  }).format(new Date(value)) + " UTC";
}

export default async function AdminAuditLogsPage({ searchParams }: AuditLogsPageProps) {
  const [supabase, params] = await Promise.all([
    requireAuditReader(),
    searchParams,
  ]);
  const actionPrefix = (params.action ?? "").trim().slice(0, 80);

  const { data, error } = await supabase.rpc("list_audit_logs", {
    target_limit: 100,
    action_prefix: actionPrefix || null,
  });
  if (error) {
    throw new Error(`Unable to load audit logs: ${error.message}`);
  }

  const logs = z.array(auditLogRowSchema).parse(data ?? []);

  return (
    <AdminPageShell
      description="Immutable record of leadership assignments, permission overrides, membership changes, and security-sensitive actions."
      title="Audit logs"
    >
      <form action="/admin/audit-logs" className="mt-6 flex flex-wrap gap-3">
        <label className="sr-only" htmlFor="audit-action-prefix">Filter by action prefix</label>
        <Input
          className="min-w-64 flex-1 bg-[var(--surface)]"
          defaultValue={actionPrefix}
          id="audit-action-prefix"
          maxLength={80}
          name="action"
          placeholder="Filter by action prefix (e.g. leadership_assignments)"
          type="search"
        />
        <Button type="submit" variant="primary">
          Filter
        </Button>
        {actionPrefix && (
          <Link className={buttonClasses({ variant: "outline" })} href="/admin/audit-logs">
            Clear
          </Link>
        )}
      </form>

      {logs.length === 0 ? (
        <div className="mt-6">
          <EmptyState
            description="No audit entries match the current prefix filter."
            title="No matching audit records"
          />
        </div>
      ) : (
        <ul className="mt-6 space-y-3">
          {logs.map((entry) => (
            <li key={entry.audit_id}>
              <Card className="p-4 sm:p-5">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <p className="font-mono text-sm font-semibold text-[var(--accent-fg)]">{entry.action}</p>
                    <p className="mt-1 text-xs text-[var(--muted)]">
                      Actor: {entry.actor_display_name || entry.actor_email || "System"}
                      {entry.target_type ? ` · Target: ${entry.target_type}` : ""}
                      {entry.target_id ? ` (${entry.target_id})` : ""}
                    </p>
                  </div>
                  <time className="text-xs text-[var(--muted)]" dateTime={entry.created_at}>
                    {formatDateTime(entry.created_at)}
                  </time>
                </div>
                {Object.keys(entry.metadata).length > 0 && (
                  <pre className="mt-3 overflow-x-auto rounded-lg border border-[var(--border)] bg-[var(--background)] p-3 font-mono text-xs text-[var(--muted)]">
                    {JSON.stringify(entry.metadata, null, 2)}
                  </pre>
                )}
              </Card>
            </li>
          ))}
        </ul>
      )}
    </AdminPageShell>
  );
}
