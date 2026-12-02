import type { Metadata } from "next";
import { EventEditor } from "@/app/admin/events/event-editor";
import { AdminPageShell } from "@/components/layout/admin-page-shell";
import { requireEventManager } from "@/lib/auth/require-event-manager";

export const metadata: Metadata = {
  title: "Create event",
  robots: { index: false, follow: false },
};

export const instant = false;

export default async function NewEventPage() {
  await requireEventManager();

  return (
    <AdminPageShell
      backHref="/admin/events"
      backLabel="Event management"
      description="Publish an event only after the schedule and participation details are confirmed."
      maxWidth="5xl"
      title="Create an event"
    >
      <div className="mt-8">
        <EventEditor />
      </div>
    </AdminPageShell>
  );
}
