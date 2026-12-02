"use client";

import { RouteErrorView } from "@/components/layout/route-error-view";

export default function AdminError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <RouteErrorView
      backHref="/admin"
      backLabel="Back to administration"
      description="We could not load this administration view right now."
      error={error}
      reset={reset}
      title="Administration view unavailable"
    />
  );
}
