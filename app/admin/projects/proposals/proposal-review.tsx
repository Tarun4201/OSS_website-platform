"use client";

import { useActionState } from "react";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Field, Textarea } from "@/components/ui/form-controls";
import {
  reviewProjectProposalAction,
  type ProposalReviewActionState,
} from "./actions";
import type { ProjectProposal } from "@/lib/project-proposal-schema";

export function ProposalReview({
  proposalId,
  status,
}: {
  proposalId: string;
  status: ProjectProposal["status"];
}) {
  const action = reviewProjectProposalAction.bind(null, proposalId);
  const [state, formAction, pending] = useActionState<ProposalReviewActionState, FormData>(action, {});

  if (status !== "submitted" && status !== "under_review") {
    return null;
  }

  return (
    <Card className="p-5 sm:p-6">
      <form action={formAction} className="space-y-4">
        {state.error && (
          <Alert variant="error">
            {state.error}
          </Alert>
        )}
        {status === "under_review" && (
          <Field
            hint="Required when rejecting; optional when approving."
            htmlFor="proposal-review-notes"
            label="Reviewer notes"
          >
            <Textarea
              className="min-h-28"
              id="proposal-review-notes"
              maxLength={4000}
              name="review_notes"
            />
          </Field>
        )}
        <div className="flex flex-wrap gap-3">
          {status === "submitted" ? (
            <Button disabled={pending} loading={pending} name="decision" type="submit" value="under_review" variant="primary">
              {pending ? "Updating..." : "Start review"}
            </Button>
          ) : (
            <>
              <Button disabled={pending} loading={pending} name="decision" type="submit" value="approved" variant="primary">
                {pending ? "Updating..." : "Approve and create project"}
              </Button>
              <Button disabled={pending} name="decision" type="submit" value="rejected" variant="destructive">
                {pending ? "Updating..." : "Reject proposal"}
              </Button>
            </>
          )}
        </div>
      </form>
    </Card>
  );
}
