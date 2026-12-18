"use client";

import { ErrorState } from "@/components/ui/states";

export default function AppError({ reset }: { error: Error; reset: () => void }) {
  return <div className="card"><ErrorState message="Something went wrong loading this page." onRetry={reset} /></div>;
}
