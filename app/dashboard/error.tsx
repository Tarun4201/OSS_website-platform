"use client";

import { RouteErrorView } from "@/components/layout/route-error-view";

export default function DashboardError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <RouteErrorView
      backHref="/dashboard"
      backLabel="Back to dashboard"
      description="We could not load this member workspace view right now."
      error={error}
      reset={reset}
      title="Dashboard view unavailable"
    />
  );
}
