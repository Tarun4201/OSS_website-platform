import type { Metadata } from "next";
import Link from "next/link";
import { CalendarDays } from "lucide-react";
import { z } from "zod";
import { PageShell } from "@/components/layout/page-shell";
import { StatusBadge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { requireVerifiedUser } from "@/lib/auth/require-verified-user";
import { registrationStatuses } from "@/lib/event-schema";

export const metadata: Metadata = {
  title: "My events",
  robots: { index: false, follow: false },
};

export const instant = false;

const registrationSchema = z.object({
  event_id: z.string().uuid(),
  status: z.enum(registrationStatuses),
  registered_at: z.string().min(1),
});

const eventSchema = z.object({
  id: z.string().uuid(),
  slug: z.string(),
  title: z.string(),
  starts_at: z.string().min(1),
  location: z.string(),
  status: z.string(),
});

const certificateSummarySchema = z.object({
  id: z.string().uuid(),
  event_id: z.string().uuid(),
  certificate_number: z.string(),
  status: z.enum(["issued", "revoked"]),
  issued_at: z.string().datetime({ offset: true }),
});

function formatDate(value: string): string {
  return new Intl.DateTimeFormat("en", {
    dateStyle: "long",
    timeStyle: "short",
    timeZone: "UTC",
  }).format(new Date(value));
}

function formatStatus(value: string): string {
  return value.replaceAll("_", " ");
}

export default async function DashboardEventsPage() {
  const supabase = await requireVerifiedUser();
  const { data: userData, error: userError } = await supabase.auth.getUser();
  if (userError) {
    throw userError;
  }
  if (!userData.user) {
    throw new Error("The authenticated user could not be loaded.");
  }

  const { data: registrationData, error: registrationError } = await supabase
    .from("event_registrations")
    .select("event_id, status, registered_at")
    .eq("user_id", userData.user.id)
    .order("registered_at", { ascending: false });

  if (registrationError) {
    throw new Error(`Unable to load your event registrations: ${registrationError.message}`);
  }

  const registrations = z.array(registrationSchema).parse(registrationData ?? []);
  const { data: certificateData, error: certificateError } = await supabase
    .from("certificates")
    .select("id, event_id, certificate_number, status, issued_at")
    .eq("user_id", userData.user.id)
    .order("issued_at", { ascending: false });

  if (certificateError) {
    throw new Error(`Unable to load your certificates: ${certificateError.message}`);
  }

  const certificates = z.array(certificateSummarySchema).parse(certificateData ?? []);
  const certificatesByEvent = new Map<string, typeof certificates>();
  for (const certificate of certificates) {
    const previous = certificatesByEvent.get(certificate.event_id) ?? [];
    previous.push(certificate);
    certificatesByEvent.set(certificate.event_id, previous);
  }

  const eventIds = [...new Set(registrations.map((registration) => registration.event_id))];
  const { data: eventData, error: eventError } = eventIds.length > 0
    ? await supabase
      .from("events")
      .select("id, slug, title, starts_at, location, status")
      .in("id", eventIds)
    : { data: [], error: null };

  if (eventError) {
    throw new Error(`Unable to load event details: ${eventError.message}`);
  }

  const events = z.array(eventSchema).parse(eventData ?? []);
  const eventsById = new Map(events.map((event) => [event.id, event]));

  return (
    <PageShell
      backHref="/dashboard"
      backLabel="Back to dashboard"
      description="Review your registrations and the latest status of events you have joined."
      eyebrow="Events"
      maxWidth="5xl"
      title="My events"
    >
      {registrations.length === 0 ? (
        <EmptyState
          actionHref="/events"
          actionLabel="Browse events"
          className="mt-8"
          description="Published events and registration details are listed in the public events calendar."
          icon={CalendarDays}
          title="You are not registered for an event"
        />
      ) : (
        <ol className="mt-8 space-y-3">
          {registrations.map((registration) => {
            const event = eventsById.get(registration.event_id);
            return (
              <li key={registration.event_id}>
                <Card>
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <h2 className="font-semibold">
                        {event ? (
                          <Link className="transition-colors hover:text-accent-fg" href={`/events/${event.slug}`}>
                            {event.title}
                          </Link>
                        ) : (
                          "Event details are no longer public"
                        )}
                      </h2>
                      {event && (
                        <p className="mt-2 text-sm text-muted">
                          {formatDate(event.starts_at)}
                          {event.location ? ` · ${event.location}` : ""}
                        </p>
                      )}
                    </div>
                    <StatusBadge
                      className="capitalize"
                      tone={
                        registration.status === "approved" || registration.status === "registered" || registration.status === "attended"
                          ? "success"
                          : registration.status === "rejected" || registration.status === "absent"
                            ? "danger"
                            : registration.status === "waitlisted" || registration.status === "pending_approval"
                              ? "warning"
                              : "neutral"
                      }
                    >
                      {formatStatus(registration.status)}
                    </StatusBadge>
                  </div>
                  <p className="mt-3 font-mono text-xs text-muted">
                    Registered <time dateTime={registration.registered_at}>{formatDate(registration.registered_at)}</time>
                  </p>
                  {(certificatesByEvent.get(registration.event_id) ?? []).length > 0 && (
                    <ul className="mt-4 space-y-2 border-t border-border pt-3">
                      {(certificatesByEvent.get(registration.event_id) ?? []).map((certificate) => (
                        <li className="flex flex-wrap items-center gap-3 text-sm" key={certificate.id}>
                          <span className="font-mono text-xs">{certificate.certificate_number}</span>
                          <StatusBadge className="capitalize" tone={certificate.status === "issued" ? "success" : "danger"}>
                            {certificate.status}
                          </StatusBadge>
                          <Link className="font-semibold text-accent-fg hover:underline" href={`/certificates/${certificate.id}`}>
                            Verify
                          </Link>
                          {certificate.status === "issued" && (
                            <Link className="font-semibold text-accent-fg hover:underline" href={`/api/certificates/${certificate.id}/download`}>
                              Download PDF
                            </Link>
                          )}
                        </li>
                      ))}
                    </ul>
                  )}
                </Card>
              </li>
            );
          })}
        </ol>
      )}
    </PageShell>
  );
}
