"use client";

import { useActionState } from "react";
import { Button } from "@/components/ui/button";
import { Select } from "@/components/ui/form-controls";
import {
  assignLeadershipRoleAction,
  revokeLeadershipRoleAction,
  setUserPermissionOverrideAction,
  type GovernanceActionState,
} from "@/app/admin/governance/actions";
import type {
  AdminUserRow,
  GovernancePermission,
  GovernanceRole,
} from "@/lib/governance-schema";

const initialState: GovernanceActionState = {};

function userLabel(user: AdminUserRow): string {
  const name = user.display_name?.trim();
  if (name && user.email) return `${name} (${user.email})`;
  return name || user.email || user.user_id;
}

export function AssignLeadershipForm({
  users,
  roles,
}: {
  users: AdminUserRow[];
  roles: GovernanceRole[];
}) {
  const [state, formAction, pending] = useActionState(assignLeadershipRoleAction, initialState);
  const verifiedUsers = users.filter((user) => user.email_verified);
  const assignableRoles = roles.filter((role) => role.role_key !== "member");

  return (
    <form action={formAction} className="mt-5 grid gap-4 rounded-xl border border-[var(--border)] bg-[var(--background)] p-4 sm:grid-cols-[1.5fr_1fr_auto] sm:items-end">
      <label className="block text-sm font-medium">
        Verified account
        <Select className="mt-2" defaultValue="" name="user_id" required>
          <option disabled value="">Choose a verified user</option>
          {verifiedUsers.map((user) => (
            <option key={user.user_id} value={user.user_id}>
              {userLabel(user)}
            </option>
          ))}
        </Select>
      </label>
      <label className="block text-sm font-medium">
        Leadership designation
        <Select className="mt-2" defaultValue="" name="role_key" required>
          <option disabled value="">Choose a role</option>
          {assignableRoles.map((role) => (
            <option key={role.role_key} value={role.role_key}>
              {role.role_name}
            </option>
          ))}
        </Select>
      </label>
      <Button
        disabled={pending || verifiedUsers.length === 0}
        loading={pending}
        type="submit"
        variant="primary"
      >
        {pending ? "Assigning..." : "Assign role"}
      </Button>
      <ActionFeedback className="sm:col-span-3" state={state} />
    </form>
  );
}

export function RevokeLeadershipButton({ assignmentId }: { assignmentId: string }) {
  const action = revokeLeadershipRoleAction.bind(null, assignmentId);
  const [state, formAction, pending] = useActionState(action, initialState);

  return (
    <form action={formAction} className="flex flex-col items-end gap-1">
      <Button
        disabled={pending}
        size="sm"
        type="submit"
        variant="outline"
      >
        {pending ? "Revoking..." : "Revoke"}
      </Button>
      <ActionFeedback state={state} />
    </form>
  );
}

export function PermissionOverrideForm({
  users,
  permissions,
}: {
  users: AdminUserRow[];
  permissions: GovernancePermission[];
}) {
  const [state, formAction, pending] = useActionState(setUserPermissionOverrideAction, initialState);

  return (
    <form action={formAction} className="mt-5 grid gap-4 rounded-xl border border-[var(--border)] bg-[var(--background)] p-4 sm:grid-cols-2 lg:grid-cols-[1.4fr_1.2fr_0.9fr_auto] lg:items-end">
      <label className="block text-sm font-medium">
        User account
        <Select className="mt-2" defaultValue="" name="user_id" required>
          <option disabled value="">Choose an account</option>
          {users.map((user) => (
            <option key={user.user_id} value={user.user_id}>
              {userLabel(user)}
            </option>
          ))}
        </Select>
      </label>
      <label className="block text-sm font-medium">
        Permission
        <Select className="mt-2" defaultValue="" name="permission_key" required>
          <option disabled value="">Choose a permission</option>
          {permissions.map((permission) => (
            <option key={permission.permission_key} value={permission.permission_key}>
              {permission.permission_key}
            </option>
          ))}
        </Select>
      </label>
      <label className="block text-sm font-medium">
        Action
        <Select className="mt-2" defaultValue="grant" name="mode" required>
          <option value="grant">Grant override</option>
          <option value="deny">Deny override</option>
          <option value="clear">Clear override</option>
        </Select>
      </label>
      <Button
        disabled={pending || users.length === 0}
        loading={pending}
        type="submit"
        variant="primary"
      >
        {pending ? "Saving..." : "Apply"}
      </Button>
      <ActionFeedback className="sm:col-span-2 lg:col-span-4" state={state} />
    </form>
  );
}

function ActionFeedback({
  state,
  className = "",
}: {
  state: GovernanceActionState;
  className?: string;
}) {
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
