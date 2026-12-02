import type { Metadata } from "next";
import { z } from "zod";
import { PageShell } from "@/components/layout/page-shell";
import { Alert } from "@/components/ui/alert";
import { StatusBadge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/form-controls";
import { requireVerifiedUser } from "@/lib/auth/require-verified-user";
import {
  notificationCategories,
  notificationCategoryLabels,
  notificationCategorySchema,
  notificationPreferenceRowSchema,
} from "@/lib/notification-schema";
import { updateNotificationPreferenceAction } from "./actions";

export const metadata: Metadata = {
  title: "Notification settings",
  robots: { index: false, follow: false },
};

export const instant = false;

type SettingsPageProps = {
  searchParams: Promise<{ saved?: string }>;
};

export default async function SettingsPage({ searchParams }: SettingsPageProps) {
  const supabase = await requireVerifiedUser();
  const { data: userData, error: userError } = await supabase.auth.getUser();
  if (userError) {
    throw userError;
  }
  if (!userData.user) {
    throw new Error("The authenticated user could not be loaded.");
  }

  const { data, error } = await supabase
    .from("notification_preferences")
    .select("category, email_enabled, in_app_enabled")
    .eq("user_id", userData.user.id)
    .order("category");

  if (error) {
    throw new Error(`Unable to load notification preferences: ${error.message}`);
  }

  const preferences = z.array(notificationPreferenceRowSchema).parse(data ?? []);
  if (preferences.length !== notificationCategories.length) {
    throw new Error("Notification preferences are incomplete for this account.");
  }

  const { saved } = await searchParams;
  const savedCategory = notificationCategorySchema.safeParse(saved);
  const preferencesByCategory = new Map(preferences.map((preference) => [preference.category, preference]));

  return (
    <PageShell
      backHref="/dashboard"
      backLabel="Back to dashboard"
      description="Choose which categories can send email or appear in your in-app notification center."
      eyebrow="Preferences"
      maxWidth="5xl"
      title="Notification settings"
    >
      {savedCategory.success && (
        <Alert className="mt-6" variant="success">
          {notificationCategoryLabels[savedCategory.data]} preferences saved.
        </Alert>
      )}
      <div className="mt-8 space-y-4">
        {notificationCategories.map((category) => {
          const preference = preferencesByCategory.get(category);
          if (!preference) {
            throw new Error(`Notification preference for ${category} is missing.`);
          }

          return (
            <Card key={category}>
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <h2 className="font-semibold">{notificationCategoryLabels[category]}</h2>
                  {category === "security" && (
                    <p className="mt-1 text-sm text-muted">Security notices are always delivered.</p>
                  )}
                </div>
                {category === "security" ? (
                  <StatusBadge tone="success">Email and in-app enabled</StatusBadge>
                ) : (
                  <form action={updateNotificationPreferenceAction} className="flex flex-wrap items-center gap-5">
                    <input name="category" type="hidden" value={category} />
                    <Checkbox defaultChecked={preference.in_app_enabled} label="In app" name="in_app_enabled" />
                    <Checkbox defaultChecked={preference.email_enabled} label="Email" name="email_enabled" />
                    <Button size="sm" type="submit" variant="outline">
                      Save
                    </Button>
                  </form>
                )}
              </div>
            </Card>
          );
        })}
      </div>
    </PageShell>
  );
}
