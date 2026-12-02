"use client";

import { useActionState } from "react";
import { Button } from "@/components/ui/button";
import {
  approveAnnouncementAction,
  archiveAnnouncementAction,
  publishAnnouncementAction,
  saveAnnouncementAction,
  toggleAnnouncementPinAction,
  type AnnouncementActionState,
} from "@/app/admin/announcements/actions";
import {
  announcementAudiences,
  announcementSensitivities,
  type AdminAnnouncement,
} from "@/lib/announcement-schema";

const initialState: AnnouncementActionState = {};
const inputClass =
  "mt-2 h-11 w-full rounded-md border border-[var(--control-border)] bg-[var(--background)] px-3 text-sm text-[var(--foreground)] placeholder:text-[var(--muted)] hover:border-[var(--foreground)]/60";
const textAreaClass =
  "mt-2 min-h-24 w-full rounded-md border border-[var(--control-border)] bg-[var(--background)] px-3 py-2 text-sm text-[var(--foreground)] placeholder:text-[var(--muted)] hover:border-[var(--foreground)]/60";

export function CreateAnnouncementForm() {
  return <AnnouncementForm />;
}

export function EditAnnouncementForm({ announcement }: { announcement: AdminAnnouncement }) {
  return <AnnouncementForm announcement={announcement} />;
}

function AnnouncementForm({ announcement }: { announcement?: AdminAnnouncement }) {
  const action = saveAnnouncementAction.bind(null, announcement?.announcement_id ?? null);
  const [state, formAction, pending] = useActionState(action, initialState);
  const values = state.values ?? {
    title: announcement?.title ?? "",
    summary: announcement?.summary ?? "",
    body: announcement?.body ?? "",
    audience: announcement?.audience ?? "public",
    sensitivity: announcement?.sensitivity ?? "routine",
    expires_at: toUtcDateTimeLocal(announcement?.expires_at),
  };
  const formKey = state.error ? JSON.stringify(values) : state.success ? "saved" : "initial";

  return (
    <form action={formAction} className="mt-5 grid gap-4 rounded-xl border border-[var(--border)] bg-[var(--background)] p-4 sm:grid-cols-2" key={formKey}>
      <label className="block text-sm font-medium sm:col-span-2">
        Title
        <input className={inputClass} defaultValue={values.title} maxLength={160} minLength={3} name="title" required />
      </label>
      <label className="block text-sm font-medium sm:col-span-2">
        Summary
        <input className={inputClass} defaultValue={values.summary} maxLength={400} minLength={10} name="summary" required />
      </label>
      <label className="block text-sm font-medium sm:col-span-2">
        Body
      <textarea className={textAreaClass} defaultValue={values.body} maxLength={8000} minLength={10} name="body" required />
      </label>
      <label className="block text-sm font-medium">
        Audience
        <select className={inputClass} defaultValue={values.audience} name="audience">
          {announcementAudiences.map((audience) => (
            <option key={audience} value={audience}>{audience}</option>
          ))}
        </select>
      </label>
      <label className="block text-sm font-medium">
        Sensitivity
        <select className={inputClass} defaultValue={values.sensitivity} name="sensitivity">
          {announcementSensitivities.map((sensitivity) => (
            <option key={sensitivity} value={sensitivity}>{sensitivity}</option>
          ))}
        </select>
      </label>
      <label className="block text-sm font-medium">
        Expires at (optional UTC)
        <input className={inputClass} defaultValue={values.expires_at} name="expires_at" type="datetime-local" />
      </label>
      <div className="flex items-end">
        <Button disabled={pending} loading={pending} type="submit" variant="primary">
          {pending ? "Saving..." : announcement ? "Save changes" : "Save draft"}
        </Button>
      </div>
      <Feedback className="sm:col-span-2" state={state} />
    </form>
  );
}

function toUtcDateTimeLocal(value: string | null | undefined): string {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return date.toISOString().slice(0, 16);
}

export function AnnouncementAdminControls({
  announcement,
  canManage,
  canApprove,
}: {
  announcement: AdminAnnouncement;
  canManage: boolean;
  canApprove: boolean;
}) {
  const publishAction = publishAnnouncementAction.bind(null, announcement.announcement_id);
  const approveAction = approveAnnouncementAction.bind(null, announcement.announcement_id);
  const archiveAction = archiveAnnouncementAction.bind(null, announcement.announcement_id);
  const pinAction = toggleAnnouncementPinAction.bind(null, announcement.announcement_id, !announcement.pinned);

  const [publishState, runPublish, publishing] = useActionState(publishAction, initialState);
  const [approveState, runApprove, approving] = useActionState(approveAction, initialState);
  const [archiveState, runArchive, archiving] = useActionState(archiveAction, initialState);
  const [pinState, runPin, pinning] = useActionState(pinAction, initialState);

  return (
    <div className="mt-4 space-y-3 border-t border-[var(--border)] pt-4">
      <div className="flex flex-wrap items-end gap-3">
        {canManage && announcement.status !== "archived" && (
          <form action={runPublish} className="flex flex-wrap items-end gap-2">
            <label className="text-xs font-medium">
              Schedule (optional UTC)
              <input
                className="mt-1 block h-9 rounded-md border border-[var(--control-border)] bg-[var(--background)] px-2 text-xs text-[var(--foreground)]"
                name="scheduled_at"
                type="datetime-local"
              />
            </label>
            <Button disabled={publishing} loading={publishing} size="sm" type="submit" variant="primary">
              {publishing ? "Updating..." : announcement.sensitivity === "sensitive" ? "Submit for approval" : "Publish / Schedule"}
            </Button>
          </form>
        )}

        {canApprove && announcement.status === "pending_approval" && (
          <form action={runApprove}>
            <Button disabled={approving} loading={approving} size="sm" type="submit" variant="primary">
              {approving ? "Approving..." : "Approve"}
            </Button>
          </form>
        )}

        {canManage && announcement.status !== "archived" && (
          <form action={runPin}>
            <Button disabled={pinning} size="sm" type="submit" variant="outline">
              {pinning ? "Saving..." : announcement.pinned ? "Unpin" : "Pin"}
            </Button>
          </form>
        )}

        {canManage && announcement.status !== "archived" && (
          <form action={runArchive}>
            <Button disabled={archiving} size="sm" type="submit" variant="destructive">
              {archiving ? "Archiving..." : "Archive"}
            </Button>
          </form>
        )}
      </div>

      <Feedback state={publishState} />
      <Feedback state={approveState} />
      <Feedback state={pinState} />
      <Feedback state={archiveState} />
    </div>
  );
}

function Feedback({ state, className = "" }: { state: AnnouncementActionState; className?: string }) {
  if (!state.error && !state.success) return null;
  return (
    <p
      className={`${className} text-xs ${state.error ? "text-[var(--danger-fg)]" : "text-[var(--success-fg)]"}`}
      role={state.error ? "alert" : "status"}
    >
      {state.error ?? state.success}
    </p>
  );
}
