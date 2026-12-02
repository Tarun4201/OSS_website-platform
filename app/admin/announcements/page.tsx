import type { Metadata } from "next";
import Link from "next/link";
import { z } from "zod";
import {
  AnnouncementAdminControls,
  CreateAnnouncementForm,
  EditAnnouncementForm,
} from "@/app/admin/announcements/announcement-forms";
import { AdminPageShell } from "@/components/layout/admin-page-shell";
import { Badge, StatusBadge } from "@/components/ui/badge";
import { buttonClasses } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import {
  adminAnnouncementSchema,
  type AdminAnnouncement,
} from "@/lib/announcement-schema";
import { requireAnnouncementManager } from "@/lib/auth/require-announcement-manager";

export const metadata: Metadata = {
  title: "Announcements administration",
  robots: { index: false, follow: false },
};

export const instant = false;

function announcementTone(status: string): "success" | "warning" | "muted" | "accent" | "neutral" {
  switch (status) {
    case "published":
      return "success";
    case "pending_approval":
      return "warning";
    case "scheduled":
      return "accent";
    case "archived":
      return "muted";
    default:
      return "neutral";
  }
}

export default async function AdminAnnouncementsPage() {
  const { supabase, canManage, canApprove } = await requireAnnouncementManager();

  const { data, error } = await supabase.rpc("list_admin_announcements");
  if (error) {
    throw error;
  }

  const parsed = z.array(adminAnnouncementSchema).safeParse(data ?? []);
  if (!parsed.success) {
    throw new Error("Unexpected announcement payload from database.");
  }

  const announcements: AdminAnnouncement[] = parsed.data;

  return (
    <AdminPageShell
      actions={
        <Link className={buttonClasses({ size: "sm", variant: "outline" })} href="/announcements">
          Public feed
        </Link>
      }
      description="Draft, schedule, approve, pin, and archive announcements for public, member, and leadership audiences."
      title="Announcements"
    >
      {canManage ? (
        <Card className="mt-8 p-6">
          <h2 className="text-lg font-semibold">New announcement</h2>
          <p className="mt-1 text-sm text-[var(--muted)]">
            Sensitive announcements require a separate approver before they can
            be published or scheduled.
          </p>
          <CreateAnnouncementForm />
        </Card>
      ) : null}

      <section className="mt-8 space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold">
            All announcements ({announcements.length})
          </h2>
        </div>

        {announcements.length === 0 ? (
          <EmptyState
            description="Create a draft announcement above to schedule or publish club updates."
            title="No announcements have been created yet"
          />
        ) : (
          <ul className="space-y-4">
            {announcements.map((announcement) => (
              <li key={announcement.announcement_id}>
                <Card className="p-6">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <div className="flex flex-wrap items-center gap-2 text-xs">
                        <StatusBadge className="uppercase tracking-wide" tone={announcementTone(announcement.status)}>
                          {announcement.status}
                        </StatusBadge>
                        <Badge tone="muted">
                          {announcement.audience}
                        </Badge>
                        <Badge tone="muted">
                          {announcement.sensitivity}
                        </Badge>
                        {announcement.pinned ? (
                          <StatusBadge tone="accent">
                            Pinned
                          </StatusBadge>
                        ) : null}
                      </div>
                      <h3 className="mt-3 text-xl font-semibold">
                        {announcement.title}
                      </h3>
                      <p className="mt-1 text-sm text-[var(--muted)]">
                        {announcement.summary}
                      </p>
                    </div>
                    <div className="text-right text-xs text-[var(--muted)]">
                      <p>Revisions: {announcement.revision_count}</p>
                      {announcement.created_by_name ? (
                        <p className="mt-1">By {announcement.created_by_name}</p>
                      ) : null}
                      {announcement.approved_by_name ? (
                        <p className="mt-1">
                          Approved by {announcement.approved_by_name}
                        </p>
                      ) : null}
                    </div>
                  </div>

                  <p className="mt-4 whitespace-pre-wrap rounded-lg border border-[var(--border)] bg-[var(--background)] p-4 text-sm leading-6">
                    {announcement.body}
                  </p>

                  <div className="mt-3 flex flex-wrap gap-4 text-xs text-[var(--muted)]">
                    {announcement.scheduled_at ? (
                      <span>
                        Scheduled:{" "}
                        {new Date(announcement.scheduled_at).toLocaleString()}
                      </span>
                    ) : null}
                    {announcement.published_at ? (
                      <span>
                        Published:{" "}
                        {new Date(announcement.published_at).toLocaleString()}
                      </span>
                    ) : null}
                    {announcement.expires_at ? (
                      <span>
                        Expires:{" "}
                        {new Date(announcement.expires_at).toLocaleString()}
                      </span>
                    ) : null}
                  </div>

                  <AnnouncementAdminControls
                    announcement={announcement}
                    canApprove={canApprove}
                    canManage={canManage}
                  />
                  {canManage && announcement.status !== "archived" ? (
                    <details className="mt-4 border-t border-[var(--border)] pt-4">
                      <summary className="cursor-pointer text-sm font-semibold text-[var(--accent-fg)]">
                        Edit announcement
                      </summary>
                      <EditAnnouncementForm announcement={announcement} />
                    </details>
                  ) : null}
                </Card>
              </li>
            ))}
          </ul>
        )}
      </section>
    </AdminPageShell>
  );
}
