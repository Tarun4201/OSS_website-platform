import type { Metadata } from "next";
import Link from "next/link";
import { z } from "zod";
import {
  CreateSponsorForm,
  CreateSponsorTierForm,
  EditSponsorTierForm,
  SponsorAdminControls,
  SponsorTierApprovalControl,
} from "@/app/admin/sponsors/sponsor-forms";
import { AdminPageShell } from "@/components/layout/admin-page-shell";
import { Badge, StatusBadge } from "@/components/ui/badge";
import { buttonClasses } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { requireSponsorManager } from "@/lib/auth/require-sponsor-manager";
import {
  adminSponsorSchema,
  adminSponsorTierSchema,
  sponsorCommunicationRowSchema,
  type SponsorCommunicationRow,
} from "@/lib/sponsor-schema";

export const metadata: Metadata = {
  title: "Sponsors & Partners administration",
  robots: { index: false, follow: false },
};

export const instant = false;

export default async function AdminSponsorsPage() {
  const { supabase, canManage, canApprove } = await requireSponsorManager();

  const [tiersRes, sponsorsRes] = await Promise.all([
    supabase.rpc("list_admin_sponsor_tiers"),
    supabase.rpc("list_admin_sponsors"),
  ]);

  if (tiersRes.error) throw tiersRes.error;
  if (sponsorsRes.error) throw sponsorsRes.error;

  const tiersParsed = z.array(adminSponsorTierSchema).safeParse(tiersRes.data ?? []);
  const sponsorsParsed = z.array(adminSponsorSchema).safeParse(sponsorsRes.data ?? []);

  if (!tiersParsed.success || !sponsorsParsed.success) {
    throw new Error("Unexpected sponsor payload from database.");
  }

  const tiers = tiersParsed.data;
  const sponsors = await Promise.all(sponsorsParsed.data.map(async (sponsor) => {
    const communicationsRes = await supabase.rpc("list_sponsor_communications", {
      target_sponsor_id: sponsor.sponsor_id,
    });
    if (communicationsRes.error) throw communicationsRes.error;
    const parsedCommunications = z.array(sponsorCommunicationRowSchema).safeParse(communicationsRes.data ?? []);
    if (!parsedCommunications.success) throw new Error("Unexpected sponsor communication payload from database.");
    return { sponsor, communications: parsedCommunications.data as SponsorCommunicationRow[] };
  }));

  return (
    <AdminPageShell
      actions={
        <Link className={buttonClasses({ size: "sm", variant: "outline" })} href="/sponsors">
          Public directory
        </Link>
      }
      description="Manage configurable sponsorship tiers, private partner contacts, pipeline stages, renewals, and public directory approvals."
      title="Sponsors & Partners"
    >
      {canManage ? (
        <div className="mt-8 grid gap-8 lg:grid-cols-2">
          <Card className="p-6">
            <h2 className="text-lg font-semibold">Create sponsorship tier</h2>
            <p className="mt-1 text-sm text-[var(--muted)]">
              Only active, approved, non-custom tiers appear on the public
              sponsors page.
            </p>
            <CreateSponsorTierForm canApprove={canApprove} />
          </Card>

          <Card className="p-6">
            <h2 className="text-lg font-semibold">Add sponsor or partner</h2>
            <p className="mt-1 text-sm text-[var(--muted)]">
              Private contact details and internal notes are never exposed
              through public directory endpoints.
            </p>
            <CreateSponsorForm tiers={tiers} />
          </Card>
        </div>
      ) : null}

      <section className="mt-10 space-y-4">
        <h2 className="text-lg font-semibold">
          Configured tiers ({tiers.length})
        </h2>
        {tiers.length === 0 ? (
          <EmptyState
            description="Create a tier above before assigning sponsors."
            title="No sponsorship tiers configured yet"
          />
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {tiers.map((tier) => (
              <Card className="p-5" key={tier.tier_id}>
                <div className="flex items-center justify-between gap-2">
                  <h3 className="font-semibold">{tier.name}</h3>
                  <StatusBadge tone={tier.is_approved ? "success" : "muted"}>
                    {tier.is_approved ? "Approved" : "Draft"}
                  </StatusBadge>
                </div>
                {tier.amount_label ? (
                  <p className="mt-1 font-mono text-xs text-[var(--accent-fg)]">
                    {tier.amount_label}
                  </p>
                ) : null}
                {tier.description ? (
                  <p className="mt-2 text-sm text-[var(--muted)]">
                    {tier.description}
                  </p>
                ) : null}
                {tier.benefits.length > 0 ? (
                  <ul className="mt-3 list-disc space-y-1 pl-4 text-xs text-[var(--muted)]">
                    {tier.benefits.map((benefit) => (
                      <li key={benefit}>{benefit}</li>
                    ))}
                  </ul>
                ) : null}
                {canManage ? (
                  <details className="mt-4 border-t border-[var(--border)] pt-4">
                    <summary className="cursor-pointer text-sm font-semibold text-[var(--accent-fg)]">Edit tier</summary>
                    <EditSponsorTierForm canApprove={canApprove} tier={tier} />
                  </details>
                ) : null}
                <SponsorTierApprovalControl canApprove={canApprove} tier={tier} />
              </Card>
            ))}
          </div>
        )}
      </section>

      <section className="mt-10 space-y-4">
        <h2 className="text-lg font-semibold">
          Sponsor pipeline ({sponsors.length})
        </h2>
        {sponsors.length === 0 ? (
          <EmptyState
            description="Add a sponsor or partner above to start tracking pipeline communications."
            title="No sponsors or inquiries in the pipeline yet"
          />
        ) : (
          <ul className="space-y-4">
            {sponsors.map(({ sponsor, communications }) => (
              <li key={sponsor.sponsor_id}>
                <Card className="p-6">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <div className="flex flex-wrap items-center gap-2 text-xs">
                        <Badge className="uppercase" tone="neutral">
                          {sponsor.pipeline_status.replaceAll("_", " ")}
                        </Badge>
                        <Badge tone="muted">
                          {sponsor.sponsorship_status.replaceAll("_", " ")}
                        </Badge>
                        {sponsor.tier_name ? (
                          <Badge tone="muted">
                            {sponsor.tier_name}
                          </Badge>
                        ) : null}
                        {sponsor.is_approved_public ? (
                          <StatusBadge tone="success">
                            Publicly listed
                          </StatusBadge>
                        ) : null}
                      </div>
                      <h3 className="mt-3 text-xl font-semibold">
                        {sponsor.organization_name}
                      </h3>
                      {sponsor.public_description ? (
                        <p className="mt-1 text-sm text-[var(--muted)]">
                          {sponsor.public_description}
                        </p>
                      ) : null}
                    </div>
                    <div className="text-right text-xs text-[var(--muted)]">
                      <p>Communications: {sponsor.communication_count}</p>
                      {sponsor.renewal_on ? (
                        <p className="mt-1">Renewal: {sponsor.renewal_on}</p>
                      ) : null}
                      {sponsor.assigned_rep_name ? (
                        <p className="mt-1">Rep: {sponsor.assigned_rep_name}</p>
                      ) : null}
                    </div>
                  </div>

                  {(sponsor.private_contact_name ||
                    sponsor.private_contact_email ||
                    sponsor.private_contact_phone ||
                    sponsor.internal_notes) ? (
                    <div className="mt-4 rounded-lg border border-[var(--border)] bg-[var(--background)] p-3 text-xs text-[var(--muted)]">
                      <p className="font-semibold text-[var(--foreground)]">
                        Private contact &amp; internal notes
                      </p>
                      {sponsor.private_contact_name ? (
                        <p className="mt-1">Contact: {sponsor.private_contact_name}</p>
                      ) : null}
                      {sponsor.private_contact_email ? (
                        <p>Email: {sponsor.private_contact_email}</p>
                      ) : null}
                      {sponsor.private_contact_phone ? (
                        <p>Phone: {sponsor.private_contact_phone}</p>
                      ) : null}
                      {sponsor.internal_notes ? (
                        <p className="mt-1 whitespace-pre-wrap">
                          Notes: {sponsor.internal_notes}
                        </p>
                      ) : null}
                    </div>
                  ) : null}

                  <SponsorAdminControls
                    canApprove={canApprove}
                    canManage={canManage}
                    sponsor={sponsor}
                    communications={communications}
                  />
                </Card>
              </li>
            ))}
          </ul>
        )}
      </section>
    </AdminPageShell>
  );
}
