import { Button } from "@/components/ui/button";
import { Field, Input, Select, Textarea } from "@/components/ui/form-controls";
import type { ProjectDocument } from "@/lib/project-documentation-schema";

type DocumentAction = (formData: FormData) => void | Promise<void>;

type ProjectDocumentEditorProps = {
  action: DocumentAction;
  document?: ProjectDocument;
  submitLabel: string;
};

export function ProjectDocumentEditor({
  action,
  document,
  submitLabel,
}: ProjectDocumentEditorProps) {
  const prefix = document ? `doc-${document.id}` : "doc-new";

  return (
    <form action={action} className="space-y-4">
      {document && <input name="document_id" type="hidden" value={document.id} />}
      <Field htmlFor={`${prefix}-title`} label="Document title" required>
        <Input
          defaultValue={document?.title}
          id={`${prefix}-title`}
          maxLength={160}
          name="title"
          required
        />
      </Field>
      <Field htmlFor={`${prefix}-slug`} label="URL slug" required>
        <Input
          className="font-mono text-sm"
          defaultValue={document?.slug}
          id={`${prefix}-slug`}
          maxLength={80}
          name="slug"
          pattern="[a-z0-9]+(-[a-z0-9]+)*"
          placeholder="getting-started"
          required
        />
      </Field>
      <Field htmlFor={`${prefix}-summary`} label="Summary">
        <Textarea
          className="min-h-20"
          defaultValue={document?.summary}
          id={`${prefix}-summary`}
          maxLength={500}
          name="summary"
        />
      </Field>
      <Field htmlFor={`${prefix}-body`} label="Markdown content" required>
        <Textarea
          className="min-h-72 font-mono text-sm leading-6"
          defaultValue={document?.body_markdown}
          id={`${prefix}-body`}
          maxLength={20000}
          name="body_markdown"
          required
        />
      </Field>
      <Field
        hint="Only reviewed and published documents are visible outside the project team."
        htmlFor={`${prefix}-visibility`}
        label="Visibility"
      >
        <Select
          defaultValue={document?.visibility ?? "project"}
          id={`${prefix}-visibility`}
          name="visibility"
        >
          <option value="project">Follow project visibility</option>
          <option value="members">Active project members only</option>
        </Select>
      </Field>
      <Button type="submit" variant="primary">
        {submitLabel}
      </Button>
    </form>
  );
}
