import type { Metadata } from "next";
import Link from "next/link";
import { PageShell } from "@/components/layout/page-shell";
import { buttonClasses } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { requireVerifiedUser } from "@/lib/auth/require-verified-user";

export const metadata: Metadata = {
  title: "Privacy",
  robots: { index: false, follow: false },
};

export const instant = false;

export default async function DashboardPrivacyPage() {
  await requireVerifiedUser();

  return (
    <PageShell
      backHref="/dashboard"
      backLabel="Back to dashboard"
      description="Review the visibility choices currently available for your OSS Club profile."
      eyebrow="Account"
      maxWidth="5xl"
      title="Privacy"
    >
      <Card className="mt-8">
        <h2 className="text-lg font-semibold">Profile visibility controls</h2>
        <p className="mt-2 max-w-2xl text-sm leading-6 text-muted">
          You can manage public profile visibility and choose whether your profile appears on the contributor leaderboard. Data export and account deletion are not yet available in the platform.
        </p>
        <Link className={buttonClasses({ variant: "outline", size: "sm", className: "mt-5" })} href="/dashboard/profile">
          Review profile privacy
        </Link>
      </Card>
    </PageShell>
  );
}
