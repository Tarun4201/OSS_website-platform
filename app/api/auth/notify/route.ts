import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { sendAuthNotification } from "@/lib/email/auth-notifications";
import { createSupabaseServerClient } from "@/lib/supabase/server";

const requestSchema = z.object({
  type: z.enum(["welcome", "password_updated", "security_alert"]),
  email: z.string().email().optional(),
  attempts: z.number().int().min(5).max(20).optional(),
});

const SECURITY_ALERT_WINDOW_MS = 15 * 60 * 1000;
const recentSecurityAlerts = new Map<string, number>();

export async function POST(request: NextRequest) {
  let rawBody: unknown;
  try {
    rawBody = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request payload." }, { status: 400 });
  }

  const parsed = requestSchema.safeParse(rawBody);
  if (!parsed.success) {
    return NextResponse.json({ error: "Unsupported notification payload." }, { status: 400 });
  }

  const { type, email, attempts } = parsed.data;
  const siteUrl = request.nextUrl.origin;

  if (type === "security_alert") {
    if (!email || !attempts || attempts < 5) {
      return NextResponse.json({ sent: false, skipped: true }, { status: 200 });
    }

    const normalizedEmail = email.trim().toLowerCase();
    const now = Date.now();
    const lastSentAt = recentSecurityAlerts.get(normalizedEmail);
    if (lastSentAt && now - lastSentAt < SECURITY_ALERT_WINDOW_MS) {
      return NextResponse.json({ sent: false, skipped: true }, { status: 200 });
    }
    recentSecurityAlerts.set(normalizedEmail, now);

    const result = await sendAuthNotification({
      type: "security_alert",
      toEmail: normalizedEmail,
      attempts,
      siteUrl,
    });
    return NextResponse.json(result, { status: 200 });
  }

  try {
    const supabase = await createSupabaseServerClient();
    if (!supabase) {
      return NextResponse.json({ sent: false, skipped: true }, { status: 200 });
    }
    const {
      data: { user },
      error,
    } = await supabase.auth.getUser();

    if (error || !user?.email) {
      return NextResponse.json({ error: "Authentication required." }, { status: 401 });
    }

    const recipientName =
      typeof user.user_metadata?.display_name === "string"
        ? user.user_metadata.display_name
        : typeof user.user_metadata?.full_name === "string"
          ? user.user_metadata.full_name
          : user.email.split("@")[0];

    if (type === "welcome") {
      if (request.cookies.get("oss_welcome_sent")?.value === "1" || user.user_metadata?.welcome_email_sent === true) {
        return NextResponse.json({ sent: false, skipped: true }, { status: 200 });
      }

      const result = await sendAuthNotification({
        type: "welcome",
        toEmail: user.email,
        recipientName,
        siteUrl,
      });

      const response = NextResponse.json(result, { status: 200 });
      response.cookies.set("oss_welcome_sent", "1", {
        httpOnly: true,
        sameSite: "lax",
        path: "/",
        maxAge: 60 * 60 * 24 * 365,
      });

      if (result.sent) {
        await supabase.auth.updateUser({ data: { welcome_email_sent: true } }).catch(() => null);
      }

      return response;
    }

    const result = await sendAuthNotification({
      type: "password_updated",
      toEmail: user.email,
      recipientName,
      siteUrl,
    });
    return NextResponse.json(result, { status: 200 });
  } catch {
    return NextResponse.json({ sent: false, skipped: true }, { status: 200 });
  }
}
