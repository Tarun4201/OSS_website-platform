import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { z } from "zod";
import { AdminPageShell } from "@/components/layout/admin-page-shell";
import { Alert } from "@/components/ui/alert";
import { Badge, StatusBadge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { Checkbox, Field, Input, Select } from "@/components/ui/form-controls";
import { requireProjectManager } from "@/lib/auth/require-project-manager";
import { projectColumns, projectRowSchema, projectStatusLabel } from "@/lib/projects";
import { projectMemberRowSchema, projectMemberRoles } from "@/lib/project-task-schema";
import { addProjectMemberAction, removeProjectMemberAction, setProjectMemberRoleAction } from "./actions";

export const metadata: Metadata = {
  title: "Manage project team",
  robots: { index: false, follow: false },
};

export const instant = false;

const profileSchema = z.object({
  id: z.string().uuid(),
  display_name: z.string().nullable(),
});

type ProjectMembersPageProps = {
  params: Promise<{ id: string }>;
  searchParams: Promise<{
    q?: string | string[];
    saved?: string | string[];
    error?: string | string[];
  }>;
};

function roleLabel(role: string): string {
  return role.replace(/\b\w/g, (letter) => letter.toUpperCase());
}

function first(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

export default async function ProjectMembersPage({
  params,
  searchParams,
}: ProjectMembersPageProps) {
  const [{ id }, query] = await Promise.all([params, searchParams]);
  if (!z.string().uuid().safeParse(id).success) notFound();

  const supabase = await requireProjectManager();
  const [projectResult, memberResult] = await Promise.all([
    supabase.from("projects").select(projectColumns).eq("id", id).maybeSingle(),
    supabase
      .from("project_members")
      .select("id, user_id, role, status, joined_at")
      .eq("project_id", id)
      .order("joined_at", { ascending: false }),
  ]);
  if (projectResult.error) {
    throw new Error(`Unable to load project details: ${projectResult.error.message}`);
  }
  if (memberResult.error) {
    throw new Error(`Unable to load project team: ${memberResult.error.message}`);
  }

  const project = projectResult.data ? projectRowSchema.parse(projectResult.data) : null;
  if (!project) notFound();
  const members = z.array(projectMemberRowSchema).parse(memberResult.data ?? []);
  const activeMemberIds = new Set(
    members.filter((member) => member.status === "active").map((member) => member.user_id),
  );
  const memberIds = [...new Set(members.map((member) => member.user_id))];
  const savedMessage = first(query.saved);
  const errorMessage = first(query.error);
  const candidateQuery = (first(query.q) ?? "").replace(/[%_]/g, "").trim().slice(0, 80);

  let candidatesQuery = supabase
    .from("profiles")
    .select("id, display_name")
    .eq("profile_visibility", "public")
    .order("display_name", { ascending: true })
    .limit(100);
  if (candidateQuery) {
    candidatesQuery = candidatesQuery.ilike("display_name", `%${candidateQuery}%`);
  }

  const [memberProfilesResult, candidatesResult] = await Promise.all([
    memberIds.length > 0
      ? supabase.from("profiles").select("id, display_name").in("id", memberIds)
      : Promise.resolve({ data: [], error: null }),
    candidatesQuery,
  ]);
  if (memberProfilesResult.error) {
    throw new Error(`Unable to load visible project member names: ${memberProfilesResult.error.message}`);
  }
  if (candidatesResult.error) {
    throw new Error(`Unable to search public user profiles: ${candidatesResult.error.message}`);
  }

  const memberNames = new Map(
    z.array(profileSchema).parse(memberProfilesResult.data ?? [])
      .map((profile) => [profile.id, profile.display_name?.trim() || null]),
  );
  const candidates = z.array(profileSchema).parse(candidatesResult.data ?? [])
    .filter((profile) => !activeMemberIds.has(profile.id));

  return (
    <AdminPageShell
      backHref={`/admin/projects/${id}`}
      backLabel="Back to project"
      badge={<Badge tone="muted">{projectStatusLabel(project.status)}</Badge>}
      description="Add verified accounts, set team roles, and remove access when a member leaves. Task assignments are cleared when access is removed."
      maxWidth="5xl"
      title={`Manage team · ${project.title}`}
    >
      {savedMessage && (
        <Alert className="mt-6" variant="success">
          {savedMessage}
        </Alert>
      )}
      {errorMessage && (
        <Alert className="mt-6" variant="error">
          {errorMessage}
        </Alert>
      )}

      {project.status === "archived" ? (
        <Alert className="mt-8" variant="info">
          Archived projects are read-only, so team membership cannot be changed.
        </Alert>
      ) : (
        <Card aria-labelledby="add-member-heading" className="mt-8 p-5 sm:p-6">
          <h2 className="text-lg font-semibold" id="add-member-heading">Add a project member</h2>
          <p className="mt-1 text-sm leading-6 text-[var(--muted)]">
            Accounts with public profiles are listed. Only verified email accounts can be added; private profiles remain private and cannot be selected here.
          </p>
          <form action={`/admin/projects/${id}/members`} className="mt-5 flex flex-wrap items-end gap-3" method="get">
            <div className="min-w-56 flex-1">
              <Field htmlFor="member-search-q" label="Search public profiles">
                <Input
                  defaultValue={candidateQuery}
                  id="member-search-q"
                  maxLength={80}
                  name="q"
                  type="search"
                />
              </Field>
            </div>
            <Button type="submit" variant="outline">
              Search
            </Button>
          </form>
          {candidates.length === 0 ? (
            <p className="mt-4 text-sm text-[var(--muted)]">
              No eligible public profiles match this search. Ask the person to verify their email and make their profile public before adding them.
            </p>
          ) : (
            <form action={addProjectMemberAction.bind(null, id)} className="mt-4 grid items-end gap-3 sm:grid-cols-[minmax(0,1fr)_12rem_auto]">
              <Field htmlFor="add-member-user" label="Account" required>
                <Select id="add-member-user" name="user_id" required>
                  <option value="">Choose a public profile</option>
                  {candidates.map((candidate) => (
                    <option key={candidate.id} value={candidate.id}>
                      {candidate.display_name?.trim() || `Account ${candidate.id.slice(0, 8)}`}
                    </option>
                  ))}
                </Select>
              </Field>
              <Field htmlFor="add-member-role" label="Role">
                <Select defaultValue="contributor" id="add-member-role" name="role">
                  {projectMemberRoles.map((role) => (
                    <option key={role} value={role}>{roleLabel(role)}</option>
                  ))}
                </Select>
              </Field>
              <Button type="submit" variant="primary">
                Add member
              </Button>
            </form>
          )}
        </Card>
      )}

      <section aria-labelledby="team-heading" className="mt-8">
        <div className="flex flex-wrap items-baseline justify-between gap-3">
          <h2 className="text-xl font-semibold" id="team-heading">Team members</h2>
          <p className="text-sm text-[var(--muted)]">{members.filter((member) => member.status === "active").length} active</p>
        </div>
        {members.length === 0 ? (
          <div className="mt-4">
            <EmptyState
              description="Add verified accounts above to build out this project team."
              title="No project members have been added yet"
            />
          </div>
        ) : (
          <ul className="mt-4 divide-y divide-[var(--border)] overflow-hidden rounded-xl border border-[var(--border)]">
            {members.map((member) => (
              <li className="flex flex-wrap items-start justify-between gap-5 bg-[var(--surface)] px-5 py-5" key={member.id}>
                <div>
                  <h3 className="font-semibold">
                    {memberNames.get(member.user_id) || `Account ${member.user_id.slice(0, 8)}`}
                  </h3>
                  <div className="mt-1.5 flex flex-wrap items-center gap-2 text-xs text-[var(--muted)]">
                    <Badge tone="accent">{roleLabel(member.role)}</Badge>
                    <StatusBadge tone={member.status === "active" ? "success" : "muted"}>
                      {roleLabel(member.status)}
                    </StatusBadge>
                    {member.status === "active" && (
                      <span>
                        Joined{" "}
                        <time dateTime={member.joined_at}>
                          {new Intl.DateTimeFormat("en", { dateStyle: "medium" }).format(new Date(member.joined_at))}
                        </time>
                      </span>
                    )}
                  </div>
                </div>
                {project.status !== "archived" && member.status === "active" && (
                  <div className="flex flex-wrap items-start gap-4">
                    <form action={setProjectMemberRoleAction.bind(null, id, member.user_id)} className="flex items-end gap-2">
                      <Field htmlFor={`member-role-${member.id}`} label="Change role">
                        <Select className="h-10 text-sm" defaultValue={member.role} id={`member-role-${member.id}`} name="role">
                          {projectMemberRoles.map((role) => (
                            <option key={role} value={role}>{roleLabel(role)}</option>
                          ))}
                        </Select>
                      </Field>
                      <Button size="sm" type="submit" variant="outline">
                        Save
                      </Button>
                    </form>
                    <details className="text-sm">
                      <summary className="min-h-10 cursor-pointer py-2 font-semibold text-[var(--danger-fg)]">Remove access</summary>
                      <form action={removeProjectMemberAction.bind(null, id, member.user_id)} className="mt-2 rounded-md border border-[var(--danger)]/40 bg-[var(--danger-soft)] p-3">
                        <div className="max-w-xs">
                          <Checkbox
                            label="I confirm this member should lose project access and have task assignments cleared."
                            name="confirm"
                            required
                          />
                        </div>
                        <Button className="mt-3" size="sm" type="submit" variant="destructive">
                          Remove member
                        </Button>
                      </form>
                    </details>
                  </div>
                )}
              </li>
            ))}
          </ul>
        )}
      </section>
    </AdminPageShell>
  );
}
