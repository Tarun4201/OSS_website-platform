import type { Metadata } from "next";
import { MfaSetup } from "@/components/auth/mfa-setup";
import { PageShell } from "@/components/layout/page-shell";

export const metadata: Metadata = {
  title: "Security and MFA",
  robots: { index: false, follow: false },
};

export default function MfaPage() {
  return (
    <PageShell
      backHref="/dashboard"
      backLabel="Back to dashboard"
      description="Privileged platform access requires a time-based one-time password from an authenticator app."
      eyebrow="Account security"
      maxWidth="5xl"
      title="Secure your account"
    >
      <div className="max-w-xl">
        <MfaSetup />
      </div>
    </PageShell>
  );
}
