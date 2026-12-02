import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowUpRight,
  Bell,
  CalendarDays,
  CircleUserRound,
  FolderKanban,
  GitPullRequest,
  ShieldCheck,
  UserRound,
  Users,
} from "lucide-react";
import { PageShell } from "@/components/layout/page-shell";
import { Card } from "@/components/ui/card";
import { SectionHeader } from "@/components/ui/section-header";

export const metadata: Metadata = {
  title: "Member dashboard",
  robots: { index: false, follow: false },
};

const dashboardGroups = [
  {
    eyebrow: "Your work",
    title: "Projects and contributions",
    items: [
      { icon: FolderKanban, label: "My projects", description: "View project workspaces and submitted proposals.", href: "/dashboard/projects" },
      { icon: GitPullRequest, label: "Contributions", description: "Track issue assignment requests and review decisions.", href: "/dashboard/contributions" },
      { icon: ArrowUpRight, label: "Browse projects", description: "Explore public projects and open-source opportunities.", href: "/projects" },
    ],
  },
  {
    eyebrow: "Club",
    title: "Events, membership and updates",
    items: [
      { icon: CalendarDays, label: "My events", description: "Review your event registrations and status.", href: "/dashboard/events" },
      { icon: Users, label: "Membership", description: "View your membership status and history.", href: "/dashboard/membership" },
      { icon: Users, label: "Recruitment", description: "Track your recruitment application and interview details.", href: "/recruitment" },
      { icon: Bell, label: "Notifications", description: "Read account and community updates.", href: "/dashboard/notifications" },
      { icon: ArrowUpRight, label: "Browse events", description: "See published events and registration details.", href: "/events" },
    ],
  },
  {
    eyebrow: "Account",
    title: "Profile, privacy and security",
    items: [
      { icon: CircleUserRound, label: "Profile", description: "Update your public profile and linked GitHub account.", href: "/dashboard/profile" },
      { icon: UserRound, label: "Privacy", description: "Manage profile visibility and leaderboard participation.", href: "/dashboard/privacy" },
      { icon: ShieldCheck, label: "Security and MFA", description: "Strengthen your account with multi-factor authentication.", href: "/dashboard/security/mfa" },
      { icon: Bell, label: "Notification settings", description: "Choose your email and in-app notification preferences.", href: "/dashboard/settings" },
    ],
  },
] as const;

export default function DashboardPage() {
  return (
    <PageShell
      description="A single place to manage your account, follow club activity, and find your next contribution."
      eyebrow="Workspace"
      title="Member dashboard"
    >
      <div className="mt-10 space-y-12">
        {dashboardGroups.map((group) => (
          <section aria-labelledby={`dashboard-group-${group.eyebrow}`} key={group.eyebrow}>
            <SectionHeader
              as="h3"
              eyebrow={group.eyebrow}
              id={`dashboard-group-${group.eyebrow}`}
              title={group.title}
            />
            <nav aria-label={`${group.title} navigation`} className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {group.items.map(({ icon: Icon, label, description, href }) => (
                <Link className="group block h-full" href={href} key={href}>
                  <Card className="flex h-full flex-col" interactive>
                    <div className="flex items-center justify-between">
                      <span className="grid size-9 place-items-center rounded-md border border-border bg-background text-accent-fg">
                        <Icon aria-hidden="true" className="size-4.5" />
                      </span>
                      <ArrowUpRight
                        aria-hidden="true"
                        className="size-4 text-muted transition-transform duration-150 group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-accent-fg"
                      />
                    </div>
                    <h2 className="mt-4 font-semibold text-foreground">{label}</h2>
                    <p className="mt-2 text-sm leading-6 text-muted">{description}</p>
                  </Card>
                </Link>
              ))}
            </nav>
          </section>
        ))}
      </div>
    </PageShell>
  );
}
