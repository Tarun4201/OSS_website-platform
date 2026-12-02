"use client";

import { useActionState } from "react";
import {
  withdrawContributionRequestAction,
  type ContributionActionState,
} from "@/app/contributions/actions";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";

export function RequestWithdrawalForm({ requestId }: { requestId: string }) {
  const actionWithRequest = withdrawContributionRequestAction.bind(null, requestId);
  const [state, action, pending] = useActionState<ContributionActionState, FormData>(
    actionWithRequest,
    {},
  );

  return (
    <form action={action} className="mt-4 space-y-2">
      {state.error ? <Alert variant="error">{state.error}</Alert> : null}
      <Button loading={pending} size="sm" type="submit" variant="destructive">
        {pending ? "Withdrawing…" : "Withdraw request"}
      </Button>
    </form>
  );
}
