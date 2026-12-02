"use client";

import { useActionState } from "react";
import {
  requestMembershipRenewalAction,
  type MembershipActionState,
} from "@/app/admin/memberships/actions";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Field, Textarea } from "@/components/ui/form-controls";

const initialState: MembershipActionState = {};

export function RequestMembershipRenewalForm() {
  const [state, formAction, pending] = useActionState(requestMembershipRenewalAction, initialState);

  return (
    <form action={formAction} className="mt-5 space-y-4">
      <Field htmlFor="renewal-message" label="Message for the membership administrators (optional)">
        <Textarea id="renewal-message" maxLength={1000} name="member_message" />
      </Field>
      {state.error ? <Alert variant="error">{state.error}</Alert> : null}
      {state.success ? <Alert variant="success">{state.success}</Alert> : null}
      <Button loading={pending} type="submit" variant="primary">
        {pending ? "Sending..." : "Request renewal"}
      </Button>
    </form>
  );
}
