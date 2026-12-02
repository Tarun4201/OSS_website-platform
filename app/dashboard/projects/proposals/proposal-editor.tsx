"use client";

import Link from "next/link";
import { useActionState } from "react";
import {
  createProjectProposalAction,
  updateProjectProposalAction,
  type ProjectProposalActionState,
} from "./actions";
import { Alert } from "@/components/ui/alert";
import { Button, buttonClasses } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Field, Input, Select, Textarea } from "@/components/ui/form-controls";
import type { ProjectProposal } from "@/lib/project-proposal-schema";

export function ProjectProposalEditor({ proposal }: { proposal?: ProjectProposal }) {
  const action = proposal
    ? updateProjectProposalAction.bind(null, proposal.id)
    : createProjectProposalAction;
  const [state, formAction, pending] = useActionState<ProjectProposalActionState, FormData>(action, {});

  return (
    <form action={formAction} className="space-y-7">
      {state.error ? <Alert variant="error">{state.error}</Alert> : null}

      <Card className="grid gap-5 sm:grid-cols-2">
        <ProposalField defaultValue={proposal?.title} label="Project title" maxLength={120} name="title" />
        <ProposalField
          defaultValue={proposal?.domain ?? "other"}
          hint="Use a lowercase slug, for example web, ai_ml, or developer-tools."
          label="Project domain"
          maxLength={40}
          name="domain"
        />
        <ProposalTextArea
          defaultValue={proposal?.short_description}
          hint="A concise summary for the project directory."
          label="Short description"
          maxLength={300}
          name="short_description"
        />
        <ProposalTextArea defaultValue={proposal?.problem_statement} label="Problem statement" maxLength={4000} name="problem_statement" />
        <ProposalTextArea defaultValue={proposal?.proposed_solution} label="Proposed solution" maxLength={4000} name="proposed_solution" />
        <ProposalTextArea defaultValue={proposal?.objectives.join("\n")} hint="One objective per line." label="Objectives" name="objectives" />
        <ProposalTextArea defaultValue={proposal?.expected_outcomes} label="Expected outcomes" maxLength={3000} name="expected_outcomes" />
        <ProposalTextArea defaultValue={proposal?.technologies.join(", ")} hint="Separate technologies with commas or new lines." label="Technology stack" name="technologies" />
        <ProposalField defaultValue={proposal?.timeline} hint="For example: 10 weeks, September–November." label="Timeline" maxLength={300} name="timeline" />
        <ProposalTextArea defaultValue={proposal?.milestones.join("\n")} hint="One milestone per line." label="Milestones" name="milestones" />
        <ProposalTextArea defaultValue={proposal?.required_skills.join("\n")} hint="One skill per line." label="Required skills" name="required_skills" />
        <ProposalTextArea defaultValue={proposal?.proposed_team.join("\n")} hint="One name or handle per line; enter Solo if applicable." label="Proposed team" name="proposed_team" />
        <ProposalField defaultValue={proposal?.proposed_project_lead ?? ""} label="Proposed project lead (optional)" maxLength={120} name="proposed_project_lead" />
        <ProposalField defaultValue={proposal?.repository_url ?? ""} hint="Use an https:// URL." label="Repository URL (optional)" name="repository_url" type="url" />
        <ProposalField defaultValue={proposal?.supporting_documentation_url ?? ""} hint="Use an https:// URL." label="Supporting documentation URL (optional)" name="supporting_documentation_url" type="url" />
        <Field htmlFor="proposal-visibility" label="Visibility">
          <Select defaultValue={proposal?.visibility ?? "public"} id="proposal-visibility" name="visibility">
            <option value="public">Public</option>
            <option value="registered">Registered users</option>
            <option value="members">Project members</option>
          </Select>
        </Field>
        <ProposalTextArea
          defaultValue={proposal?.submission_rationale}
          hint="Explain why the project is valuable to the OSS Club community."
          label="Submission rationale"
          maxLength={2000}
          name="submission_rationale"
        />
      </Card>

      <Alert variant="info">
        You can save an incomplete draft. All required details are checked when you submit. Approval creates a project listing but does not assign project membership or GitHub permissions.
      </Alert>

      <div className="flex flex-wrap items-center gap-3">
        <Button loading={pending} name="intent" type="submit" value="draft" variant="outline">
          {pending ? "Saving..." : "Save draft"}
        </Button>
        <Button loading={pending} name="intent" type="submit" value="submit" variant="primary">
          {pending ? "Saving..." : "Submit proposal"}
        </Button>
        <Link className={buttonClasses({ variant: "ghost" })} href="/dashboard/projects/proposals">
          Cancel
        </Link>
      </div>
    </form>
  );
}

function ProposalField({
  label,
  name,
  defaultValue,
  hint,
  type = "text",
  maxLength,
}: {
  label: string;
  name: string;
  defaultValue?: string;
  hint?: string;
  type?: "text" | "url";
  maxLength?: number;
}) {
  const id = `proposal-${name}`;
  const hintId = hint ? `${id}-hint` : undefined;

  return (
    <Field hint={hint} htmlFor={id} label={label}>
      <Input
        aria-describedby={hintId}
        defaultValue={defaultValue}
        id={id}
        maxLength={maxLength}
        name={name}
        type={type}
      />
    </Field>
  );
}

function ProposalTextArea({
  label,
  name,
  defaultValue,
  hint,
  maxLength,
}: {
  label: string;
  name: string;
  defaultValue?: string;
  hint?: string;
  maxLength?: number;
}) {
  const id = `proposal-${name}`;
  const hintId = hint ? `${id}-hint` : undefined;

  return (
    <Field className="sm:col-span-2" hint={hint} htmlFor={id} label={label}>
      <Textarea
        aria-describedby={hintId}
        defaultValue={defaultValue}
        id={id}
        maxLength={maxLength}
        name={name}
      />
    </Field>
  );
}
