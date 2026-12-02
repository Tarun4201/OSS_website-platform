"use client";

import { useActionState } from "react";
import {
  reviewContributionRequestAction,
  type ContributionActionState,
} from "@/app/contributions/actions";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Field, Textarea } from "@/components/ui/form-controls";
import type { ContributionRequest } from "@/lib/contribution-schema";

export function ContributionReviewForm({ request }: { request: ContributionRequest }) {
  const actionWithRequest = reviewContributionRequestAction.bind(null, request.id);
  const [state, action, pending] = useActionState<ContributionActionState, FormData>(
    actionWithRequest,
    {},
  );
  const decisions = request.status === "submitted"
    ? [
        { value: "under_review", label: "Start review", variant: "secondary" as const },
        { value: "expired", label: "Expire", variant: "outline" as const },
      ]
    : [
        { value: "approved", label: "Approve", variant: "primary" as const },
        { value: "rejected", label: "Reject", variant: "destructive" as const },
        { value: "expired", label: "Expire", variant: "outline" as const },
      ];

  return (
    <form action={action} className="mt-5 grid gap-4 border-t border-border pt-4">
      <Field htmlFor={`review-notes-${request.id}`} label="Review notes">
        <Textarea
          id={`review-notes-${request.id}`}
          maxLength={4000}
          name="review_notes"
          placeholder="Feedback for the contributor; a reason is required to reject."
          rows={3}
        />
      </Field>
      {state.error ? <Alert variant="error">{state.error}</Alert> : null}
      <div className="flex flex-wrap gap-2">
        {decisions.map(({ value, label, variant }) => (
          <Button
            key={value}
            loading={pending}
            name="decision"
            size="sm"
            type="submit"
            value={value}
            variant={variant}
          >
            {pending ? "Saving…" : label}
          </Button>
        ))}
      </div>
      {request.status === "approved" && (
        <p className="text-xs text-muted">
          The assignment must still be made manually on GitHub.
        </p>
      )}
    </form>
  );
}
