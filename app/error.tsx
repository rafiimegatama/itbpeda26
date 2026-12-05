"use client";

import { useEffect } from "react";
import { Button } from "@/components/ui/button";
import { AlertTriangle } from "lucide-react";

export default function Error({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    // Client-side error boundary. Server logs are handled by lib/logger.
    console.error(error);
  }, [error]);

  return (
    <div className="mx-auto mt-16 max-w-md text-center">
      <AlertTriangle className="mx-auto h-10 w-10 text-danger" />
      <h2 className="mt-4 text-lg font-semibold text-cloud-white">Something went wrong</h2>
      <p className="mt-2 text-sm text-muted">
        An unexpected error occurred. No data was changed.
      </p>
      <Button className="mt-6" onClick={reset}>
        Try again
      </Button>
    </div>
  );
}
