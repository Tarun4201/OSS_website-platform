"use client";

import Link from "next/link";
import { useActionState } from "react";
import { Alert } from "@/components/ui/alert";
import { Button, buttonClasses } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import {
  Checkbox,
  Field as FormField,
  Input,
  Select,
  Textarea,
} from "@/components/ui/form-controls";
import { createEventAction, updateEventAction, type EventActionState } from "@/app/admin/events/actions";
import {
  eventEligibilities,
  eventFormats,
  eventStatuses,
  type Event,
  toEventDateTimeInput,
} from "@/lib/event-schema";

const initialState: EventActionState = {};

const formatLabels: Record<(typeof eventFormats)[number], string> = {
  in_person: "In person",
  online: "Online",
  hybrid: "Hybrid",
};

const eligibilityLabels: Record<(typeof eventEligibilities)[number], string> = {
  public: "Open to everyone",
  members: "Active club members",
};

const statusLabels: Record<(typeof eventStatuses)[number], string> = {
  draft: "Draft",
  published: "Published",
  cancelled: "Cancelled",
  completed: "Completed",
};

export function EventEditor({ event }: { event?: Event }) {
  const action = event ? updateEventAction.bind(null, event.id) : createEventAction;
  const [state, formAction, pending] = useActionState(action, initialState);

  return (
    <form action={formAction} className="space-y-7">
      {state.error && (
        <Alert variant="error">
          {state.error}
        </Alert>
      )}

      <Card className="grid gap-5 p-5 sm:grid-cols-2 sm:p-6">
        <Field label="Event title" name="title" required defaultValue={event?.title} maxLength={160} />
        <Field label="URL slug" name="slug" required defaultValue={event?.slug} maxLength={100} pattern="[a-z0-9]+(-[a-z0-9]+)*" hint="Use lowercase letters, numbers, and hyphens." />
        <div className="sm:col-span-2">
          <FormField htmlFor="event-summary" label="Short summary" required>
            <Textarea
              className="min-h-20"
              defaultValue={event?.summary}
              id="event-summary"
              maxLength={400}
              name="summary"
              required
            />
          </FormField>
        </div>
        <div className="sm:col-span-2">
          <FormField htmlFor="event-description" label="Event description">
            <Textarea
              className="min-h-40"
              defaultValue={event?.description}
              id="event-description"
              maxLength={10000}
              name="description"
            />
          </FormField>
        </div>
        <Field label="Starts (IST)" name="starts_at" required type="datetime-local" defaultValue={event ? toEventDateTimeInput(event.starts_at) : undefined} />
        <Field label="Ends (IST)" name="ends_at" required type="datetime-local" defaultValue={event ? toEventDateTimeInput(event.ends_at) : undefined} />
        <Field label="Registration opens (IST)" name="registration_opens_at" required type="datetime-local" defaultValue={event ? toEventDateTimeInput(event.registration_opens_at) : toEventDateTimeInput(new Date().toISOString())} />
        <Field label="Registration closes (IST)" name="registration_closes_at" type="datetime-local" defaultValue={event?.registration_closes_at ? toEventDateTimeInput(event.registration_closes_at) : ""} hint="Optional. Leave blank to close registration when the event starts." />
        <Field label="Location or meeting link" name="location" maxLength={250} defaultValue={event?.location} hint="Use a public venue or a safe meeting link; do not enter private attendee details." />

        <FormField htmlFor="event-format" label="Format">
          <Select defaultValue={event?.format ?? "in_person"} id="event-format" name="format">
            {eventFormats.map((format) => <option key={format} value={format}>{formatLabels[format]}</option>)}
          </Select>
        </FormField>
        <FormField htmlFor="event-eligibility" label="Eligibility">
          <Select defaultValue={event?.eligibility ?? "public"} id="event-eligibility" name="eligibility">
            {eventEligibilities.map((eligibility) => <option key={eligibility} value={eligibility}>{eligibilityLabels[eligibility]}</option>)}
          </Select>
        </FormField>
      </Card>

      <Card className="grid gap-5 p-5 sm:grid-cols-2 sm:p-6">
        <Field label="Capacity" name="capacity" type="number" min={1} max={100000} defaultValue={event?.capacity === null || event?.capacity === undefined ? "" : String(event.capacity)} hint="Leave blank for unlimited registration." />
        <FormField htmlFor="event-status" label="Publication status">
          <Select defaultValue={event?.status ?? "draft"} id="event-status" name="status">
            {eventStatuses.map((status) => <option key={status} value={status}>{statusLabels[status]}</option>)}
          </Select>
        </FormField>
        <div className="sm:col-span-2">
          <Checkbox
            defaultChecked={event?.waitlist_enabled ?? false}
            label="Enable waitlist when the event reaches capacity"
            name="waitlist_enabled"
          />
        </div>
        <div className="sm:col-span-2">
          <Checkbox
            defaultChecked={event?.approval_required ?? false}
            hint="Registrations wait for review. Rejecting one frees the place and may move the next waitlisted person into the review queue."
            label="Require organizer approval"
            name="approval_required"
          />
        </div>
        <p className="text-xs leading-5 text-[var(--muted)] sm:col-span-2">
          Event date and time inputs use India Standard Time (IST). Only published events appear on the public website.
        </p>
      </Card>

      <div className="flex flex-wrap items-center gap-3">
        <Button disabled={pending} loading={pending} type="submit" variant="primary">
          {pending ? "Saving..." : event ? "Save event" : "Create event"}
        </Button>
        <Link className={buttonClasses({ variant: "outline" })} href="/admin/events">
          Cancel
        </Link>
      </div>
    </form>
  );
}

function Field({
  label,
  name,
  hint,
  ...attributes
}: {
  label: string;
  name: string;
  hint?: string;
  defaultValue?: string;
  required?: boolean;
  maxLength?: number;
  pattern?: string;
  type?: string;
  min?: number;
  max?: number;
}) {
  const fieldId = `event-${name}`;
  const hintId = hint ? `${fieldId}-hint` : undefined;

  return (
    <FormField hint={hint} htmlFor={fieldId} label={label} required={attributes.required}>
      <Input
        aria-describedby={hintId}
        id={fieldId}
        name={name}
        {...attributes}
      />
    </FormField>
  );
}
