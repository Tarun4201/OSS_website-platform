import type { Metadata } from "next";
import { z } from "zod";
import { ContactInquiryStatusForm } from "@/components/contact/contact-inquiry-status-form";
import { AdminPageShell } from "@/components/layout/admin-page-shell";
import { StatusBadge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { requireContactManager } from "@/lib/auth/require-contact-manager";
import { contactInquiryRowSchema } from "@/lib/contact-inquiry-schema";

export const metadata: Metadata = {
  title: "Contact inquiries",
  robots: { index: false, follow: false },
};

export const instant = false;

function formatInquiryDate(value: string): string {
  return new Intl.DateTimeFormat("en", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "Asia/Kolkata",
  }).format(new Date(value)) + " IST";
}

export default async function ContactInquiryManagementPage() {
  const supabase = await requireContactManager();
  const { data, error } = await supabase.rpc("list_contact_inquiries");
  if (error) {
    throw new Error(`Unable to load contact inquiries: ${error.message}`);
  }

  const inquiries = z.array(contactInquiryRowSchema).parse(data ?? []);

  return (
    <AdminPageShell
      description="Inquiry details are visible only to authorized contact managers. The inbox lists the latest 100 submissions."
      maxWidth="5xl"
      title="Contact inquiries"
    >
      {inquiries.length === 0 ? (
        <div className="mt-8">
          <EmptyState
            description="New public contact form submissions will appear here."
            title="No inquiries received"
          />
        </div>
      ) : (
        <ul className="mt-8 space-y-4">
          {inquiries.map((inquiry) => (
            <li key={inquiry.inquiry_id}>
              <Card className="p-5 sm:p-6">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <p className="font-semibold">{inquiry.subject}</p>
                    <p className="mt-1 text-sm text-[var(--muted)]">
                      {inquiry.name} · <a className="text-[var(--accent-fg)] hover:underline" href={`mailto:${inquiry.email}`}>{inquiry.email}</a>
                    </p>
                  </div>
                  <StatusBadge tone={inquiry.status === "open" ? "success" : "muted"}>
                    {inquiry.status}
                  </StatusBadge>
                </div>
                <p className="mt-3 text-xs text-[var(--muted)]">
                  Received <time dateTime={inquiry.created_at}>{formatInquiryDate(inquiry.created_at)}</time>
                </p>
                <p className="mt-4 whitespace-pre-wrap text-sm leading-6">{inquiry.message}</p>
                <ContactInquiryStatusForm inquiryId={inquiry.inquiry_id} status={inquiry.status} />
              </Card>
            </li>
          ))}
        </ul>
      )}
    </AdminPageShell>
  );
}
