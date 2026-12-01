"use client";

import { Button } from "@/components/ui/button";

export default function Error({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <div className="grid place-items-center rounded-2xl border border-dashed p-12 text-center">
      <h2 className="font-heading text-xl font-semibold">Something went wrong</h2>
      <p className="mt-1 text-sm text-muted-foreground">The page could not be loaded. Please try again.</p>
      <Button className="mt-4" onClick={reset}>Try again</Button>
    </div>
  );
}
