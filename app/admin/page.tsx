import type { Metadata } from "next";
import Link from "next/link";
import {
  Award,
  Bell,
  CalendarDays,
  FileCode2,
  FolderGit2,
  KeyRound,
  LayoutTemplate,
  Mail,
  ScrollText,
  ShieldCheck,
  UserCheck,
  UserPlus,
  Users,
} from "lucide-react";
import { AdminPageShell } from "@/components/layout/admin-page-shell";
import { Badge } from "@/components/ui/badge";
import { SectionHeader } from "@/components/ui/section-header";

export const metadata: Metadata = {
  title: "Administration",
  robots: { index: false, follow: false },
};

const adminGroups = [
  {
    id: "people-governance",
    title: "People & Governance",
    description: "Manage member accounts, official club memberships, leadership roles, and access control.",
    tools: [
      { label: "Users", description: "Inspect member accounts, verification status, and role assignments.", href: "/admin/users", icon: Users },
      { label: "Leadership & roles", description: "Assign and revoke core-team designations and club roles.", href: "/admin/roles", icon: Award },
      { label: "Permission overrides", description: "Grant or deny fine-grained capability overrides.", href: "/admin/permissions", icon: KeyRound },
      { label: "Memberships", description: "Review applications, invitations, renewals, and lifecycle actions.", href: "/admin/memberships", icon: UserCheck },
      { label: "Recruitment", description: "Manage application cycles and evaluate candidate submissions.", href: "/admin/recruitment", icon: UserPlus },
    ],
  },
  {
    id: "content-programs",
    title: "Content & Programs",
    description: "Publish projects, community events, announcements, sponsors, and homepage revisions.",
    tools: [
      { label: "Projects", description: "Create curated entries, edit metadata, and assign maintainers.", href: "/admin/projects", icon: FolderGit2 },
      { label: "Project proposals", description: "Review member-submitted project proposals for approval.", href: "/admin/projects/proposals", icon: FileCode2 },
      { label: "Events", description: "Create events, approve registrations, record attendance, and issue certificates.", href: "/admin/events", icon: CalendarDays },
      { label: "Announcements", description: "Publish club news, pinned banners, and scheduled bulletins.", href: "/admin/announcements", icon: Bell },
      { label: "Sponsors", description: "Manage partner tiers, logos, and visibility across the site.", href: "/admin/sponsors", icon: ShieldCheck },
      { label: "Homepage content", description: "Edit homepage copy, ordering, and publish immutable CMS revisions.", href: "/admin/homepage", icon: LayoutTemplate },
    ],
  },
  {
    id: "operations-system",
    title: "Operations & Audit",
    description: "Respond to incoming inquiries and inspect privileged administrative history.",
    tools: [
      { label: "Contact inquiries", description: "Triage and respond to public contact form submissions.", href: "/admin/contact", icon: Mail },
      { label: "Audit logs", description: "Inspect security-sensitive and administrative activity logs.", href: "/admin/audit-logs", icon: ScrollText },
    ],
  },
] as const;

const upcomingTools = [
  "Community moderation",
  "Analytics",
  "Platform settings",
] as const;

export default function AdminPage() {
  return (
    <AdminPageShell
      backHref="/dashboard"
      backLabel="Member dashboard"
      description="Manage the club workflows currently available to authorized administrators."
      title="Administration"
    >
      <div className="mt-8 space-y-10">
        {adminGroups.map((group) => (
          <section aria-labelledby={group.id} key={group.id}>
            <SectionHeader
              description={group.description}
              id={group.id}
              title={group.title}
            />
            <nav aria-label={group.title} className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {group.tools.map(({ label, description, href, icon: Icon }) => (
                <Link
                  className="group rounded-xl border border-[var(--border)] bg-[var(--surface)] p-5 transition-colors hover:border-[var(--accent-fg)]"
                  href={href}
                  key={href}
                >
                  <div className="flex items-center gap-3">
                    <span className="flex size-9 shrink-0 items-center justify-center rounded-lg border border-[var(--border)] bg-[var(--background)] text-[var(--accent-fg)]">
                      <Icon aria-hidden="true" className="size-4" />
                    </span>
                    <span className="font-semibold text-[var(--foreground)] group-hover:text-[var(--accent-fg)]">
                      {label}
                    </span>
                  </div>
                  <p className="mt-3 text-xs leading-5 text-[var(--muted)]">{description}</p>
                </Link>
              ))}
            </nav>
          </section>
        ))}

        <section aria-labelledby="upcoming-admin-tools">
          <SectionHeader
            id="upcoming-admin-tools"
            title="More tools in development"
          />
          <ul className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {upcomingTools.map((label) => (
              <li className="flex items-center justify-between gap-3 rounded-xl border border-dashed border-[var(--border)] bg-[var(--surface)]/50 px-4 py-4 text-sm" key={label}>
                <span className="text-[var(--muted)]">{label}</span>
                <Badge tone="muted">Planned</Badge>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </AdminPageShell>
  );
}
