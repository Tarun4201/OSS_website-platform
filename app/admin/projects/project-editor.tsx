"use client";

import Link from "next/link";
import { useActionState } from "react";
import { Alert } from "@/components/ui/alert";
import { Button, buttonClasses } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import {
  Checkbox,
  Field as FormField,
  Input,
  Select,
  Textarea,
} from "@/components/ui/form-controls";
import { createProjectAction, updateProjectAction, type ProjectActionState } from "./actions";
import { projectStatuses, projectStatusLabel, type Project } from "@/lib/project-schema";

export function ProjectEditor({ project }: { project?: Project }) {
  const action = project
    ? updateProjectAction.bind(null, project.id)
    : createProjectAction;
  const [state, formAction, pending] = useActionState<ProjectActionState, FormData>(action, {});

  return (
    <form action={formAction} className="space-y-7">
      {state.error && (
        <Alert variant="error">
          {state.error}
        </Alert>
      )}

      <Card className="grid gap-5 p-5 sm:grid-cols-2 sm:p-6">
        <Field label="Project title" name="title" required defaultValue={project?.title} maxLength={120} />
        <Field label="URL slug" name="slug" required defaultValue={project?.slug} maxLength={100} pattern="[a-z0-9]+(-[a-z0-9]+)*" hint="Lowercase letters, numbers, and hyphens." />
        <Field label="Category" name="category" required defaultValue={project?.category ?? "other"} maxLength={40} pattern="[a-z0-9][a-z0-9_-]*" hint="For example: web, data, or developer-tools." />
        <Field label="Technology stack" name="technologies" defaultValue={project?.technologies.join(", ")} hint="Separate technologies with commas." />
        <div className="sm:col-span-2">
          <FormField htmlFor="project-summary" label="Short description" required>
            <Textarea
              defaultValue={project?.summary}
              id="project-summary"
              maxLength={300}
              name="summary"
              required
            />
          </FormField>
        </div>
        <div className="sm:col-span-2">
          <FormField htmlFor="project-description" label="Project description">
            <Textarea
              className="min-h-40"
              defaultValue={project?.description}
              id="project-description"
              maxLength={8000}
              name="description"
            />
          </FormField>
        </div>
      </Card>

      <Card className="grid gap-5 p-5 sm:grid-cols-2 sm:p-6">
        <FormField htmlFor="project-status" label="Project status">
          <Select defaultValue={project?.status ?? "planning"} id="project-status" name="status">
            {projectStatuses.map((status) => <option key={status} value={status}>{projectStatusLabel(status)}</option>)}
          </Select>
        </FormField>
        <FormField htmlFor="project-visibility" label="Visibility">
          <Select defaultValue={project?.visibility ?? "public"} id="project-visibility" name="visibility">
            <option value="public">Public</option>
            <option value="registered">Registered users</option>
            <option value="members">Project members</option>
          </Select>
        </FormField>
        <Field label="Repository URL" name="repository_url" defaultValue={project?.repository_url ?? ""} type="url" hint={project?.source === "github_org" ? "GitHub-managed; edits are handled by synchronization." : "Optional. Use an https:// URL."} readOnly={project?.source === "github_org"} />
        <Field label="Documentation URL" name="docs_url" defaultValue={project?.docs_url ?? ""} type="url" hint="Optional. Use an https:// URL." />
        <Field label="Cover image URL" name="cover_image_url" defaultValue={project?.cover_image_url ?? ""} type="url" hint="Optional. Use an https:// URL." />
        <Field label="Display order" name="display_order" defaultValue={String(project?.display_order ?? 0)} type="number" min={0} max={10000} hint="Lower numbers appear first." />
        <div className="sm:col-span-2">
          <Checkbox
            defaultChecked={project?.featured ?? false}
            label="Feature this project in the public directory"
            name="featured"
          />
        </div>
      </Card>

      {!project && (
        <Alert variant="info">
          This form creates approved external projects. GitHub organization projects and repository statistics are managed by synchronization.
        </Alert>
      )}

      <div className="flex flex-wrap items-center gap-3">
        <Button disabled={pending} loading={pending} type="submit" variant="primary">
          {pending ? "Saving..." : project ? "Save project" : "Create project"}
        </Button>
        <Link className={buttonClasses({ variant: "outline" })} href="/admin/projects">
          Cancel
        </Link>
      </div>
    </form>
  );
}

function Field({
  label,
  name,
  defaultValue,
  hint,
  ...attributes
}: {
  label: string;
  name: string;
  defaultValue?: string;
  hint?: string;
  required?: boolean;
  maxLength?: number;
  pattern?: string;
  type?: string;
  min?: number;
  max?: number;
  readOnly?: boolean;
}) {
  const fieldId = `project-${name}`;
  const hintId = hint ? `${fieldId}-hint` : undefined;

  return (
    <FormField hint={hint} htmlFor={fieldId} label={label} required={attributes.required}>
      <Input
        aria-describedby={hintId}
        className="read-only:opacity-70"
        defaultValue={defaultValue}
        id={fieldId}
        name={name}
        {...attributes}
      />
    </FormField>
  );
}
