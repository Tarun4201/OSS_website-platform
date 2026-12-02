"use client";

import { useActionState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/form-controls";
import {
  createMembershipInvitationAction,
  reviewMembershipRequestAction,
  revokeMembershipInvitationAction,
  type MembershipActionState,
} from "@/app/admin/memberships/actions";

const initialState: MembershipActionState = {};

export function MembershipInvitationForm() {
  const [state, formAction, pending] = useActionState(createMembershipInvitationAction, initialState);

  return (
    <form action={formAction} className="mt-5 flex flex-col gap-3 sm:flex-row">
      <label className="sr-only" htmlFor="membership-invitation-email">Email address</label>
      <Input
        autoComplete="email"
        className="min-w-0 flex-1"
        id="membership-invitation-email"
        name="email"
        placeholder="person@example.com"
        required
        type="email"
      />
      <Button disabled={pending} loading={pending} type="submit" variant="primary">
        {pending ? "Sending..." : "Send invitation"}
      </Button>
      {state.error && <p className="text-sm text-[var(--danger-fg)] sm:basis-full" role="alert">{state.error}</p>}
      {state.success && <p className="text-sm text-[var(--success-fg)] sm:basis-full" role="status">{state.success}</p>}
    </form>
  );
}

export function MembershipRequestReview({
  membershipId,
}: {
  membershipId: string;
}) {
  const reviewAction = reviewMembershipRequestAction.bind(null, membershipId);
  const [approveState, approveAction, approving] = useActionState(reviewAction, initialState);
  const [rejectState, rejectAction, rejecting] = useActionState(reviewAction, initialState);

  return (
    <div className="mt-4 space-y-3">
      <form action={approveAction} className="flex flex-col gap-3 sm:flex-row sm:items-end">
        <input name="decision" type="hidden" value="approve" />
        <div className="min-w-0 flex-1">
          <label className="mb-2 block text-sm font-medium" htmlFor={`expiration-${membershipId}`}>
            Last active day (UTC)
          </label>
          <Input
            id={`expiration-${membershipId}`}
            name="expiration_date"
            required
            type="date"
          />
        </div>
        <Button
          disabled={approving || rejecting}
          loading={approving}
          type="submit"
          variant="primary"
        >
          {approving ? "Approving..." : "Approve"}
        </Button>
      </form>
      {approveState.error && <p className="text-sm text-[var(--danger-fg)]" role="alert">{approveState.error}</p>}
      <form action={rejectAction}>
        <input name="decision" type="hidden" value="reject" />
        <Button
          disabled={approving || rejecting}
          size="sm"
          type="submit"
          variant="outline"
        >
          {rejecting ? "Declining..." : "Decline request"}
        </Button>
      </form>
      {rejectState.error && <p className="text-sm text-[var(--danger-fg)]" role="alert">{rejectState.error}</p>}
    </div>
  );
}

export function RevokeMembershipInvitation({ invitationId }: { invitationId: string }) {
  const revokeAction = revokeMembershipInvitationAction.bind(null, invitationId);
  const [state, formAction, pending] = useActionState(revokeAction, initialState);

  return (
    <form action={formAction}>
      <Button
        disabled={pending}
        size="sm"
        type="submit"
        variant="outline"
      >
        {pending ? "Revoking..." : "Revoke"}
      </Button>
      {state.error && <p className="mt-2 text-sm text-[var(--danger-fg)]" role="alert">{state.error}</p>}
    </form>
  );
}
