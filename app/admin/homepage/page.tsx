import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { z } from "zod";
import { HomepageEditor } from "@/app/admin/homepage/homepage-editor";
import { AdminPageShell } from "@/components/layout/admin-page-shell";
import { Alert } from "@/components/ui/alert";
import { StatusBadge } from "@/components/ui/badge";
import { EmptyState } from "@/components/ui/empty-state";
import { requireHomepageManager } from "@/lib/auth/require-homepage-manager";
import {
  homepageContentSchema,
  parsedDefaultHomepageContent,
} from "@/lib/homepage-content-schema";

export const metadata: Metadata = {
  title: "Homepage content",
  robots: { index: false, follow: false },
};

export const instant = false;

const versionSchema = z.object({
  id: z.string().uuid(),
  revision: z.number().int().positive(),
  status: z.enum(["draft", "scheduled", "published"]),
  scheduled_at: z.string().datetime({ offset: true }).nullable(),
  published_at: z.string().datetime({ offset: true }).nullable(),
  created_at: z.string().datetime({ offset: true }),
});

const versionListSchema = z.array(versionSchema);
const uuidSchema = z.string().uuid();

function formatVersionDate(value: string) {
  return new Intl.DateTimeFormat("en-IN", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "Asia/Kolkata",
  }).format(new Date(value));
}

function versionTone(status: "draft" | "scheduled" | "published"): "success" | "accent" | "neutral" {
  switch (status) {
    case "published":
      return "success";
    case "scheduled":
      return "accent";
    default:
      return "neutral";
  }
}

export default async function AdminHomepagePage({
  searchParams,
}: {
  searchParams: Promise<{ source?: string; saved?: string }>;
}) {
  const params = await searchParams;
  const supabase = await requireHomepageManager();
  const { data: versionRows, error: versionError } = await supabase.rpc("list_homepage_content_versions");
  if (versionError) {
    throw new Error(`Unable to load homepage revisions: ${versionError.message}`);
  }
  const versions = versionListSchema.parse(versionRows ?? []);

  let content = parsedDefaultHomepageContent;
  const sourceId = params.source ?? versions[0]?.id;
  if (sourceId) {
    if (!uuidSchema.safeParse(sourceId).success) {
      notFound();
    }

    const { data, error } = await supabase.rpc("get_homepage_content_version", {
      target_id: sourceId,
    });
    if (error) {
      if (error.code === "22023") notFound();
      throw new Error(`Unable to load homepage revision: ${error.message}`);
    }
    content = homepageContentSchema.parse(data);
  }

  const savedMessage = params.saved === "draft"
    ? "Draft saved as a new revision."
    : params.saved === "publish"
      ? "Homepage revision published."
      : params.saved === "schedule"
        ? "Homepage revision scheduled."
        : null;

  return (
    <AdminPageShell
      description="Edit homepage copy, calls to action, section visibility and section order. Images use HTTPS URLs. Saving always creates an immutable revision; restoring an older revision creates another revision rather than overwriting history."
      title="Homepage content"
    >
      {savedMessage ? (
        <Alert className="mt-6" variant="success">
          {savedMessage}
        </Alert>
      ) : null}

      <HomepageEditor content={content} />

      <section className="mt-12">
        <h2 className="text-2xl font-semibold">Revision history</h2>
        <p className="mt-2 text-sm text-[var(--muted)]">Preview any saved revision or load its content to edit and save it as a new revision.</p>
        {versions.length === 0 ? (
          <div className="mt-5">
            <EmptyState
              description="The public homepage continues to use its built-in default content until you publish a revision."
              title="No saved revisions yet"
            />
          </div>
        ) : (
          <ol className="mt-5 divide-y divide-[var(--border)] overflow-hidden rounded-xl border border-[var(--border)]">
            {versions.map((version) => (
              <li className="flex flex-wrap items-center justify-between gap-4 bg-[var(--surface)] px-4 py-4" key={version.id}>
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="font-semibold">Revision {version.revision}</p>
                    <StatusBadge className="capitalize" tone={versionTone(version.status)}>
                      {version.status}
                    </StatusBadge>
                  </div>
                  <p className="mt-1 text-xs text-[var(--muted)]">
                    Created {formatVersionDate(version.created_at)}
                    {version.scheduled_at ? ` · Scheduled ${formatVersionDate(version.scheduled_at)}` : ""}
                    {version.published_at ? ` · Published ${formatVersionDate(version.published_at)}` : ""}
                  </p>
                </div>
                <div className="flex gap-4 text-sm font-semibold">
                  <Link className="text-[var(--accent-fg)] hover:underline" href={`/admin/homepage/preview/${version.id}`}>Preview</Link>
                  <Link className="text-[var(--accent-fg)] hover:underline" href={`/admin/homepage?source=${version.id}`}>Load as new revision</Link>
                </div>
              </li>
            ))}
          </ol>
        )}
      </section>
    </AdminPageShell>
  );
}
