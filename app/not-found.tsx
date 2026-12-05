import Link from "next/link";
import { Button } from "@/components/ui/button";

export default function NotFound() {
  return (
    <div className="mx-auto mt-16 max-w-md text-center">
      <p className="font-mono text-4xl font-semibold text-[var(--accent)]">404</p>
      <h2 className="mt-4 text-lg font-semibold text-cloud-white">Page not found</h2>
      <p className="mt-2 text-sm text-muted">This route does not exist.</p>
      <Link href="/">
        <Button className="mt-6">Back to dashboard</Button>
      </Link>
    </div>
  );
}
