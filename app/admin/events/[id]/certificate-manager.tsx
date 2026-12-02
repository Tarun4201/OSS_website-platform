"use client";

import Link from "next/link";
import { useActionState } from "react";
import { Alert } from "@/components/ui/alert";
import { Button, buttonClasses } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Checkbox, Field as FormField, Input } from "@/components/ui/form-controls";
import {
  issueEventCertificateAction,
  revokeEventCertificateAction,
  saveCertificateTemplateAction,
  type EventActionState,
} from "@/app/admin/events/actions";
import { type Certificate, type CertificateHistoryEntry, type CertificateTemplate } from "@/lib/certificate-schema";
import { registrationStatuses } from "@/lib/event-schema";

const initialState: EventActionState = {};

type CertificateRegistration = {
  id: string;
  displayName: string | null;
  status: (typeof registrationStatuses)[number];
  eligibilityReason: string | null;
};

export function CertificateManager({
  eventId,
  registrations,
  template,
  certificates,
  history,
}: {
  eventId: string;
  registrations: CertificateRegistration[];
  template: CertificateTemplate | null;
  certificates: Certificate[];
  history: CertificateHistoryEntry[];
}) {
  const certificateByRegistration = new Map<string, Certificate[]>();
  const certificateById = new Map(certificates.map((certificate) => [certificate.id, certificate]));

  for (const certificate of certificates) {
    const previous = certificateByRegistration.get(certificate.registration_id) ?? [];
    previous.push(certificate);
    certificateByRegistration.set(certificate.registration_id, previous);
  }

  return (
    <section aria-labelledby="event-certificates-heading" className="mt-10">
      <h2 className="text-xl font-semibold" id="event-certificates-heading">Certificates</h2>
      <p className="mt-2 text-sm text-[var(--muted)]">
        Configure the certificate appearance and eligibility rules, then issue certificates to qualifying participants.
        Current rules support attendance and organizer-approved registration; all selected rules must be met.
      </p>

      <CertificateTemplateForm eventId={eventId} template={template} />

      <h3 className="mt-8 text-lg font-semibold">Participant eligibility and issuance</h3>
      {registrations.length === 0 ? (
        <p className="mt-4 rounded-lg border border-dashed border-[var(--border)] p-6 text-sm text-[var(--muted)]">
          There are no registrations to evaluate.
        </p>
      ) : (
        <ul className="mt-4 divide-y divide-[var(--border)] rounded-xl border border-[var(--border)]">
          {registrations.map((registration) => (
            <RegistrationCertificate
              certificates={certificateByRegistration.get(registration.id) ?? []}
              eventId={eventId}
              key={registration.id}
              registration={registration}
            />
          ))}
        </ul>
      )}

      {history.length > 0 && (
        <div className="mt-8">
          <h3 className="text-lg font-semibold">Issuance and revocation history</h3>
          <ol className="mt-3 space-y-2 text-sm">
            {history.map((entry) => {
              const certificate = certificateById.get(entry.certificate_id);
              const participantName = registrations.find(
                (registration) => registration.id === certificate?.registration_id,
              )?.displayName || certificate?.participant_name || "Participant";

              return (
                <li className="rounded-lg border border-[var(--border)] p-3" key={entry.id}>
                  <span className="font-medium capitalize">{entry.action}</span>
                  {" "}certificate for {participantName}
                  <span className="text-[var(--muted)]">
                    {" "}· {formatDate(entry.created_at)}
                    {entry.reason ? ` · ${entry.reason}` : ""}
                  </span>
                </li>
              );
            })}
          </ol>
        </div>
      )}
    </section>
  );
}

function CertificateTemplateForm({
  eventId,
  template,
}: {
  eventId: string;
  template: CertificateTemplate | null;
}) {
  const action = saveCertificateTemplateAction.bind(null, eventId);
  const [state, formAction, pending] = useActionState(action, initialState);
  const conditions = template?.eligibility_conditions ?? ["attendance"];

  return (
    <Card className="mt-5 p-5">
      <form action={formAction} className="grid gap-4 sm:grid-cols-2">
        <h3 className="text-lg font-semibold sm:col-span-2">Certificate template</h3>
        <Field defaultValue={template?.title ?? "Certificate of Participation"} label="Certificate title" name="title" maxLength={120} required />
        <Field defaultValue={template?.issuer_name ?? "Open Source Software Club"} label="Issuing organization" name="issuer_name" maxLength={120} required />
        <Field defaultValue={template?.signatory_name ?? ""} label="Signatory name" name="signatory_name" maxLength={120} />
        <Field defaultValue={template?.signatory_title ?? ""} label="Signatory title" name="signatory_title" maxLength={120} />
        <FormField htmlFor="cert-accent_color" label="Accent color">
          <input
            className="h-11 w-full rounded-md border border-[var(--control-border)] bg-[var(--background)] px-2"
            defaultValue={template?.accent_color ?? "#2da44e"}
            id="cert-accent_color"
            name="accent_color"
            type="color"
          />
        </FormField>
        <fieldset className="space-y-2 sm:col-span-2">
          <legend className="text-sm font-medium">Eligibility requirements</legend>
          <Checkbox
            defaultChecked={conditions.includes("attendance")}
            label="Marked attended"
            name="eligibility_conditions"
            value="attendance"
          />
          <Checkbox
            defaultChecked={conditions.includes("registration_approval")}
            label="Registration approved by an organizer"
            name="eligibility_conditions"
            value="registration_approval"
          />
          <p className="text-xs leading-5 text-[var(--muted)]">
            Participation duration, assignments, assessments, and project submission are not tracked yet.
          </p>
        </fieldset>
        {state.error && (
          <div className="sm:col-span-2">
            <Alert variant="error">{state.error}</Alert>
          </div>
        )}
        {state.success && (
          <div className="sm:col-span-2">
            <Alert variant="success">{state.success}</Alert>
          </div>
        )}
        <div className="sm:col-span-2">
          <Button disabled={pending} loading={pending} type="submit" variant="primary">
            {pending ? "Saving..." : "Save template"}
          </Button>
        </div>
      </form>
    </Card>
  );
}

function RegistrationCertificate({
  eventId,
  registration,
  certificates,
}: {
  eventId: string;
  registration: CertificateRegistration;
  certificates: Certificate[];
}) {
  const activeCertificate = certificates.find((certificate) => certificate.status === "issued");
  const latestCertificate = certificates[0];
  const participantName = registration.displayName || "Attendee";

  return (
    <li className="flex flex-col gap-3 p-4 sm:flex-row sm:items-start sm:justify-between">
      <div>
        <p className="font-medium">{participantName}</p>
        <p className="mt-1 text-xs capitalize text-[var(--muted)]">
          Registration: {registration.status.replaceAll("_", " ")}
        </p>
        {registration.eligibilityReason && (
          <p className="mt-2 text-xs text-[var(--muted)]">
            Not eligible: {registration.eligibilityReason}
          </p>
        )}
        {latestCertificate?.status === "revoked" && (
          <p className="mt-2 text-xs text-[var(--warning-fg)]">
            Previous certificate revoked: {latestCertificate.revocation_reason}
          </p>
        )}
      </div>

      {activeCertificate ? (
        <div className="flex flex-wrap items-start gap-3">
          <Link
            className={buttonClasses({ size: "sm", variant: "outline" })}
            href={`/api/certificates/${activeCertificate.id}/download`}
          >
            Download PDF
          </Link>
          <RevokeCertificate eventId={eventId} certificate={activeCertificate} />
        </div>
      ) : registration.eligibilityReason ? null : (
        <IssueCertificate eventId={eventId} registration={registration} />
      )}
    </li>
  );
}

function IssueCertificate({
  eventId,
  registration,
}: {
  eventId: string;
  registration: CertificateRegistration;
}) {
  const action = issueEventCertificateAction.bind(null, eventId, registration.id);
  const [state, formAction, pending] = useActionState(action, initialState);

  return (
    <div className="flex flex-col items-end gap-2">
      <form action={formAction}>
        <Button disabled={pending} loading={pending} size="sm" type="submit" variant="primary">
          {pending ? "Issuing..." : "Issue certificate"}
        </Button>
      </form>
      {state.error && <p className="max-w-xs text-right text-xs text-[var(--danger-fg)]" role="alert">{state.error}</p>}
      {state.success && <p className="text-right text-xs text-[var(--success-fg)]" role="status">{state.success}</p>}
    </div>
  );
}

function RevokeCertificate({
  eventId,
  certificate,
}: {
  eventId: string;
  certificate: Certificate;
}) {
  const action = revokeEventCertificateAction.bind(null, eventId, certificate.id);
  const [state, formAction, pending] = useActionState(action, initialState);

  return (
    <form action={formAction} className="flex flex-col items-end gap-2">
      <Input
        aria-label={`Reason for revoking ${certificate.certificate_number}`}
        className="h-9 text-xs sm:w-64"
        maxLength={1000}
        name="reason"
        placeholder="Revocation reason"
        required
      />
      <Button disabled={pending} size="sm" type="submit" variant="destructive">
        {pending ? "Revoking..." : "Revoke"}
      </Button>
      {state.error && <p className="max-w-xs text-right text-xs text-[var(--danger-fg)]" role="alert">{state.error}</p>}
      {state.success && <p className="text-right text-xs text-[var(--success-fg)]" role="status">{state.success}</p>}
    </form>
  );
}

function Field({
  label,
  name,
  ...attributes
}: {
  label: string;
  name: string;
  defaultValue?: string;
  maxLength?: number;
  required?: boolean;
}) {
  return (
    <FormField htmlFor={`cert-${name}`} label={label} required={attributes.required}>
      <Input
        id={`cert-${name}`}
        name={name}
        {...attributes}
      />
    </FormField>
  );
}

function formatDate(value: string): string {
  return new Intl.DateTimeFormat("en", {
    dateStyle: "medium",
    timeZone: "UTC",
  }).format(new Date(value));
}
