import type { Metadata } from "next";
import Link from "next/link";
import { Plus } from "lucide-react";
import { z } from "zod";
import { AdminPageShell } from "@/components/layout/admin-page-shell";
import { Badge, StatusBadge } from "@/components/ui/badge";
import { buttonClasses } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { eventColumns, eventRowSchema, formatEventDate } from "@/lib/event-schema";
import { requireEventManager } from "@/lib/auth/require-event-manager";

export const metadata: Metadata = {
  title: "Event management",
  robots: { index: false, follow: false },
};

export const instant = false;

const eventListSchema = z.array(eventRowSchema.pick({
  id: true,
  slug: true,
  title: true,
  starts_at: true,
  status: true,
  format: true,
}));

const statusLabels = {
  draft: "Draft",
  published: "Published",
  cancelled: "Cancelled",
  completed: "Completed",
} as const;

function eventTone(status: string): "success" | "warning" | "danger" | "muted" | "neutral" {
  switch (status) {
    case "published":
      return "success";
    case "cancelled":
      return "danger";
    case "completed":
      return "muted";
    default:
      return "neutral";
  }
}

export default async function AdminEventsPage() {
  const supabase = await requireEventManager();
  const { data, error } = await supabase
    .from("events")
    .select(eventColumns)
    .order("starts_at", { ascending: false });

  if (error) {
    throw new Error(`Unable to load managed events: ${error.message}`);
  }

  const events = eventListSchema.parse(data ?? []);

  return (
    <AdminPageShell
      actions={
        <Link className={buttonClasses({ variant: "primary" })} href="/admin/events/new">
          <Plus aria-hidden="true" className="size-4" /> Create event
        </Link>
      }
      description="Publish confirmed activities, set registration capacity and manage public event details."
      title="Event management"
    >
      {events.length === 0 ? (
        <div className="mt-8">
          <EmptyState
            actionHref="/admin/events/new"
            actionLabel="Create event"
            description="Add an event when its schedule, location and eligibility have been confirmed."
            title="No events yet"
          />
        </div>
      ) : (
        <>
          <ul className="mt-8 space-y-3 md:hidden">
            {events.map((event) => (
              <li key={event.id}>
                <Card className="p-4">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <p className="font-semibold">{event.title}</p>
                      <p className="mt-1 font-mono text-xs text-[var(--muted)]">{event.slug}</p>
                    </div>
                    <StatusBadge tone={eventTone(event.status)}>
                      {statusLabels[event.status]}
                    </StatusBadge>
                  </div>
                  <div className="mt-3 flex flex-wrap items-center gap-2 text-xs text-[var(--muted)]">
                    <Badge tone="muted">{event.format.replaceAll("_", " ")}</Badge>
                    <span>{formatEventDate(event.starts_at)}</span>
                  </div>
                  <div className="mt-4 flex justify-end border-t border-[var(--border)] pt-3">
                    <Link className="text-sm font-semibold text-[var(--accent-fg)] hover:underline" href={`/admin/events/${event.id}`}>
                      Edit <span className="sr-only">{event.title}</span>
                    </Link>
                  </div>
                </Card>
              </li>
            ))}
          </ul>

          <div className="mt-8 hidden overflow-x-auto rounded-xl border border-[var(--border)] md:block">
            <table className="w-full min-w-[42rem] border-collapse text-left text-sm">
              <thead className="sticky top-0 bg-[var(--surface)] text-xs uppercase tracking-wide text-[var(--muted)]">
                <tr>
                  <th className="px-4 py-3 font-medium">Event</th>
                  <th className="px-4 py-3 font-medium">Date</th>
                  <th className="px-4 py-3 font-medium">Status</th>
                  <th className="px-4 py-3 font-medium">Format</th>
                  <th className="px-4 py-3"><span className="sr-only">Actions</span></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border)]">
                {events.map((event) => (
                  <tr className="bg-[var(--background)] transition-colors hover:bg-[var(--surface)]/50" key={event.id}>
                    <td className="px-4 py-4">
                      <p className="font-semibold">{event.title}</p>
                      <p className="mt-1 font-mono text-xs text-[var(--muted)]">{event.slug}</p>
                    </td>
                    <td className="px-4 py-4 text-[var(--muted)]">{formatEventDate(event.starts_at)}</td>
                    <td className="px-4 py-4">
                      <StatusBadge tone={eventTone(event.status)}>
                        {statusLabels[event.status]}
                      </StatusBadge>
                    </td>
                    <td className="px-4 py-4 capitalize">{event.format.replaceAll("_", " ")}</td>
                    <td className="px-4 py-4 text-right">
                      <Link className="font-semibold text-[var(--accent-fg)] hover:underline" href={`/admin/events/${event.id}`}>
                        Edit <span className="sr-only">{event.title}</span>
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </AdminPageShell>
  );
}
