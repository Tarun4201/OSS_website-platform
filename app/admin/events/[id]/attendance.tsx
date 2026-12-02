"use client";

import { useActionState, useEffect, useState } from "react";
import { Alert } from "@/components/ui/alert";
import { StatusBadge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { updateEventAttendanceAction, type EventActionState } from "@/app/admin/events/actions";
import { registrationStatuses } from "@/lib/event-schema";

const initialState: EventActionState = {};

type AttendanceRegistration = {
  id: string;
  displayName: string | null;
  status: (typeof registrationStatuses)[number];
  registeredAt: string;
};

function statusTone(status: AttendanceRegistration["status"]): "success" | "warning" | "danger" | "muted" | "neutral" {
  switch (status) {
    case "attended":
    case "approved":
    case "registered":
      return "success";
    case "absent":
    case "rejected":
    case "cancelled":
      return "danger";
    case "pending_approval":
    case "waitlisted":
      return "warning";
    default:
      return "muted";
  }
}

export function EventAttendance({
  eventId,
  eventEndsAt,
  registrations,
}: {
  eventId: string;
  eventEndsAt: string;
  registrations: AttendanceRegistration[];
}) {
  const [eventEnded, setEventEnded] = useState(false);

  useEffect(() => {
    const updateEventEnded = () => setEventEnded(Date.parse(eventEndsAt) <= Date.now());
    updateEventEnded();
    const intervalId = window.setInterval(updateEventEnded, 60_000);
    return () => window.clearInterval(intervalId);
  }, [eventEndsAt]);

  return (
    <section aria-labelledby="event-attendance-heading" className="mt-10">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="text-xl font-semibold" id="event-attendance-heading">Attendance</h2>
          <p className="mt-2 text-sm text-[var(--muted)]">
            {registrations.length} registration{registrations.length === 1 ? "" : "s"}
          </p>
        </div>
      </div>

      {!eventEnded && (
        <Alert className="mt-4" variant="info">
          Attendance can be recorded after the event ends.
        </Alert>
      )}

      {registrations.length === 0 ? (
        <p className="mt-4 rounded-lg border border-dashed border-[var(--border)] bg-[var(--surface)] p-6 text-sm text-[var(--muted)]">
          No one has registered for this event yet.
        </p>
      ) : (
        <div className="mt-4 overflow-x-auto rounded-xl border border-[var(--border)]">
          <table className="w-full min-w-[42rem] border-collapse text-left text-sm">
            <thead className="sticky top-0 bg-[var(--surface)] text-xs uppercase tracking-wide text-[var(--muted)]">
              <tr>
                <th className="px-4 py-3 font-medium">Attendee</th>
                <th className="px-4 py-3 font-medium">Registered</th>
                <th className="px-4 py-3 font-medium">Status</th>
                <th className="px-4 py-3"><span className="sr-only">Attendance actions</span></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border)]">
              {registrations.map((registration) => (
                <tr className="bg-[var(--background)]" key={registration.id}>
                  <td className="px-4 py-4 font-medium">{registration.displayName || "Attendee"}</td>
                  <td className="px-4 py-4 text-[var(--muted)]">
                    <time dateTime={registration.registeredAt}>{formatDate(registration.registeredAt)}</time>
                  </td>
                  <td className="px-4 py-4">
                    <StatusBadge className="capitalize" tone={statusTone(registration.status)}>
                      {registration.status.replaceAll("_", " ")}
                    </StatusBadge>
                  </td>
                  <td className="px-4 py-4 text-right">
                    {eventEnded && isAttendanceEligible(registration.status) ? (
                      <AttendanceControls eventId={eventId} registration={registration} />
                    ) : (
                      <span className="text-xs text-[var(--muted)]">No attendance action</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}

function AttendanceControls({
  eventId,
  registration,
}: {
  eventId: string;
  registration: AttendanceRegistration;
}) {
  const action = updateEventAttendanceAction.bind(null, eventId, registration.id);
  const [state, formAction, pending] = useActionState(action, initialState);

  return (
    <div className="inline-flex flex-col items-end gap-2">
      <form action={formAction} className="flex flex-wrap justify-end gap-2">
        <Button
          disabled={pending || registration.status === "attended"}
          loading={pending}
          name="status"
          size="sm"
          type="submit"
          value="attended"
          variant="outline"
        >
          {pending ? "Saving..." : "Mark attended"}
        </Button>
        <Button
          disabled={pending || registration.status === "absent"}
          name="status"
          size="sm"
          type="submit"
          value="absent"
          variant="outline"
        >
          Mark absent
        </Button>
      </form>
      {state.error && <p className="max-w-xs text-right text-xs text-[var(--danger-fg)]" role="alert">{state.error}</p>}
      {state.success && <p className="text-right text-xs text-[var(--success-fg)]" role="status">{state.success}</p>}
    </div>
  );
}

function isAttendanceEligible(status: AttendanceRegistration["status"]): boolean {
  return ["registered", "approved", "attended", "absent"].includes(status);
}

function formatDate(value: string): string {
  return new Intl.DateTimeFormat("en", {
    dateStyle: "medium",
    timeZone: "UTC",
  }).format(new Date(value));
}
