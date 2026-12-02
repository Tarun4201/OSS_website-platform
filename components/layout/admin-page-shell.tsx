import type { ReactNode } from "react";
import { PageShell } from "@/components/layout/page-shell";
import { Badge } from "@/components/ui/badge";

type AdminPageShellProps = {
  title: string;
  description: string;
  backHref?: string;
  backLabel?: string;
  actions?: ReactNode;
  maxWidth?: "5xl" | "6xl" | "7xl";
  badge?: ReactNode;
  children?: ReactNode;
};

export function AdminPageShell({
  title,
  description,
  backHref = "/admin",
  backLabel = "Administration",
  actions,
  maxWidth = "6xl",
  badge,
  children,
}: AdminPageShellProps) {
  return (
    <PageShell
      actions={actions}
      backHref={backHref}
      backLabel={backLabel}
      badge={badge ?? <Badge tone="accent">Admin</Badge>}
      description={description}
      eyebrow="Administration"
      maxWidth={maxWidth}
      title={title}
    >
      {children}
    </PageShell>
  );
}
