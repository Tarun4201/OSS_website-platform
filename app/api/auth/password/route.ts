import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { sendAuthNotification } from "@/lib/email/auth-notifications";
import { createSupabaseServerClient } from "@/lib/supabase/server";

const passwordSchema = z.object({
  password: z
    .string()
    .min(8, "Password must be at least 8 characters.")
    .regex(/[A-Za-z]/, "Password must include at least one letter.")
    .regex(/\d/, "Password must include at least one number."),
});

const EMAIL_COOLDOWN_MS = 60_000;
const recentPasswordEmails = new Map<string, number>();

export async function POST(request: NextRequest) {
  let rawBody: unknown;
  try {
    rawBody = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request payload." }, { status: 400 });
  }

  const parsed = passwordSchema.safeParse(rawBody);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid password." },
      { status: 400 },
    );
  }

  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return NextResponse.json(
      { error: "Authentication is not configured. Contact a platform administrator." },
      { status: 503 },
    );
  }

  const {
    data: { user },
    error: userError,
  } = await supabase.auth.getUser();

  if (userError || !user?.email) {
    return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  }

  const { error: updateError } = await supabase.auth.updateUser({
    password: parsed.data.password,
  });

  if (updateError) {
    return NextResponse.json({ error: updateError.message }, { status: 400 });
  }

  const now = Date.now();
  const lastEmailAt = recentPasswordEmails.get(user.id) ?? 0;
  if (now - lastEmailAt >= EMAIL_COOLDOWN_MS) {
    recentPasswordEmails.set(user.id, now);
    const recipientName =
      typeof user.user_metadata?.display_name === "string"
        ? user.user_metadata.display_name
        : typeof user.user_metadata?.full_name === "string"
          ? user.user_metadata.full_name
          : user.email.split("@")[0];

    await sendAuthNotification({
      type: "password_updated",
      toEmail: user.email,
      recipientName,
      siteUrl: request.nextUrl.origin,
    }).catch(() => null);
  }

  await supabase.auth.signOut({ scope: "others" }).catch(() => null);

  return NextResponse.json({ updated: true }, { status: 200 });
}
