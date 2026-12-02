import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { sendAuthNotification } from "@/lib/email/auth-notifications";
import { createSupabaseServerClient } from "@/lib/supabase/server";

const requestSchema = z.object({
  type: z.enum(["welcome", "password_updated"]),
});

const sentWelcomeUserIds = new Set<string>();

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

  const { type } = parsed.data;
  const siteUrl = request.nextUrl.origin;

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
      if (sentWelcomeUserIds.has(user.id) || user.user_metadata?.welcome_email_sent === true) {
        return NextResponse.json({ sent: false, skipped: true }, { status: 200 });
      }

      const result = await sendAuthNotification({
        type: "welcome",
        toEmail: user.email,
        recipientName,
        siteUrl,
      });

      if (result.sent) {
        sentWelcomeUserIds.add(user.id);
        await supabase.auth.updateUser({ data: { welcome_email_sent: true } }).catch(() => null);
      }

      return NextResponse.json(result, { status: 200 });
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
