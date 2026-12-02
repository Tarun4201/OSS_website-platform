"use client";

import { useActionState } from "react";
import { Button } from "@/components/ui/button";
import { reviewEventRegistrationAction, type EventActionState } from "@/app/admin/events/actions";
import { registrationStatuses } from "@/lib/event-schema";

const initialState: EventActionState = {};

type ReviewRegistration = {
  id: string;
  displayName: string | null;
  status: (typeof registrationStatuses)[number];
  registeredAt: string;
};

export function EventRegistrationReview({
  eventId,
  registrations,
}: {
  eventId: string;
  registrations: ReviewRegistration[];
}) {
  const pendingRegistrations = registrations.filter(
    (registration) => registration.status === "pending_approval",
  );

  return (
    <section aria-labelledby="event-registration-review-heading" className="mt-10">
      <h2 className="text-xl font-semibold" id="event-registration-review-heading">
        Registration review
      </h2>
      <p className="mt-2 text-sm text-[var(--muted)]">
        {pendingRegistrations.length} registration{pendingRegistrations.length === 1 ? "" : "s"} awaiting approval
      </p>

      {pendingRegistrations.length === 0 ? (
        <p className="mt-4 rounded-lg border border-dashed border-[var(--border)] bg-[var(--surface)] p-6 text-sm text-[var(--muted)]">
          There are no registrations to review.
        </p>
      ) : (
        <ul className="mt-4 divide-y divide-[var(--border)] overflow-hidden rounded-xl border border-[var(--border)] bg-[var(--surface)]">
          {pendingRegistrations.map((registration) => (
            <li className="flex flex-wrap items-center justify-between gap-4 p-4" key={registration.id}>
              <div>
                <p className="font-medium">{registration.displayName || "Attendee"}</p>
                <p className="mt-1 text-xs text-[var(--muted)]">
                  Registered <time dateTime={registration.registeredAt}>{formatDate(registration.registeredAt)}</time>
                </p>
              </div>
              <ReviewControls eventId={eventId} registration={registration} />
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

function ReviewControls({
  eventId,
  registration,
}: {
  eventId: string;
  registration: ReviewRegistration;
}) {
  const action = reviewEventRegistrationAction.bind(null, eventId, registration.id);
  const [state, formAction, pending] = useActionState(action, initialState);
  const attendeeName = registration.displayName || "attendee";

  return (
    <div className="flex flex-col items-end gap-2">
      <form action={formAction} className="flex flex-wrap justify-end gap-2">
        <Button
          aria-label={`Approve registration for ${attendeeName}`}
          disabled={pending}
          loading={pending}
          name="decision"
          size="sm"
          type="submit"
          value="approve"
          variant="primary"
        >
          {pending ? "Saving..." : "Approve"}
        </Button>
        <Button
          aria-label={`Reject registration for ${attendeeName}`}
          disabled={pending}
          name="decision"
          size="sm"
          type="submit"
          value="reject"
          variant="outline"
        >
          Reject
        </Button>
      </form>
      {state.error && <p className="max-w-xs text-right text-xs text-[var(--danger-fg)]" role="alert">{state.error}</p>}
      {state.success && <p className="text-right text-xs text-[var(--success-fg)]" role="status">{state.success}</p>}
    </div>
  );
}

function formatDate(value: string): string {
  return new Intl.DateTimeFormat("en", {
    dateStyle: "medium",
    timeZone: "UTC",
  }).format(new Date(value));
}
