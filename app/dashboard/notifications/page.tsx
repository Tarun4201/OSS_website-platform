import type { Metadata } from "next";
import Link from "next/link";
import { Bell } from "lucide-react";
import { z } from "zod";
import { PageShell } from "@/components/layout/page-shell";
import { StatusBadge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { requireVerifiedUser } from "@/lib/auth/require-verified-user";
import { notificationCategoryLabels, notificationRowSchema } from "@/lib/notification-schema";
import { markAllNotificationsReadAction, markNotificationReadAction } from "./actions";

export const metadata: Metadata = {
  title: "Notifications",
  robots: { index: false, follow: false },
};

export const instant = false;

function getInternalHref(href: string | null): string | null {
  if (!href || !href.startsWith("/") || href.startsWith("//") || href.startsWith("/\\")) {
    return null;
  }
  return href;
}

function formatDate(value: string): string {
  return new Intl.DateTimeFormat("en", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "UTC",
  }).format(new Date(value));
}

export default async function NotificationsPage() {
  const supabase = await requireVerifiedUser();
  const { data, error } = await supabase
    .from("notifications")
    .select("id, category, title, body, href, created_at, read_at")
    .order("created_at", { ascending: false });

  if (error) {
    throw new Error(`Unable to load notifications: ${error.message}`);
  }

  const notifications = z.array(notificationRowSchema).parse(data ?? []);
  const unreadCount = notifications.filter((notification) => !notification.read_at).length;

  return (
    <PageShell
      actions={
        unreadCount > 0 ? (
          <form action={markAllNotificationsReadAction}>
            <Button size="sm" type="submit" variant="outline">
              Mark all as read
            </Button>
          </form>
        ) : undefined
      }
      backHref="/dashboard"
      backLabel="Back to dashboard"
      description="Updates about your membership, projects, and activity on the OSS Club platform."
      eyebrow="Inbox"
      maxWidth="5xl"
      title="Notifications"
    >
      <p className="mt-6 font-mono text-xs text-muted">
        {unreadCount === 0 ? "You are all caught up." : `${unreadCount} unread notification${unreadCount === 1 ? "" : "s"}.`}
      </p>

      {notifications.length === 0 ? (
        <EmptyState
          className="mt-6"
          description="Important account and community updates will appear here."
          icon={Bell}
          title="No notifications yet"
        />
      ) : (
        <ol className="mt-6 space-y-3">
          {notifications.map((notification) => {
            const href = getInternalHref(notification.href);
            return (
              <li
                className={`rounded-xl border p-5 transition-colors ${
                  notification.read_at
                    ? "border-border bg-background"
                    : "border-accent-fg/45 bg-surface"
                }`}
                key={notification.id}
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-xs uppercase tracking-wide text-muted">
                        {notificationCategoryLabels[notification.category]}
                      </span>
                      {!notification.read_at && <StatusBadge tone="accent">Unread</StatusBadge>}
                    </div>
                    <h2 className="mt-2 font-semibold">{notification.title}</h2>
                  </div>
                  <time className="font-mono text-xs text-muted" dateTime={notification.created_at}>
                    {formatDate(notification.created_at)}
                  </time>
                </div>
                <p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-muted">{notification.body}</p>
                <div className="mt-4 flex flex-wrap items-center gap-4">
                  {href && (
                    <Link className="text-sm font-semibold text-accent-fg hover:underline" href={href}>
                      View details
                    </Link>
                  )}
                  {!notification.read_at && (
                    <form action={markNotificationReadAction}>
                      <input name="notification_id" type="hidden" value={notification.id} />
                      <button className="min-h-9 text-sm font-semibold text-muted transition-colors hover:text-foreground" type="submit">
                        Mark as read
                      </button>
                    </form>
                  )}
                </div>
              </li>
            );
          })}
        </ol>
      )}
    </PageShell>
  );
}
