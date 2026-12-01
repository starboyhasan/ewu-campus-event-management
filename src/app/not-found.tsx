import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";

export default function NotFound() {
  return (
    <main id="main" className="grid min-h-dvh place-items-center p-6 text-center">
      <div>
        <p className="font-heading text-6xl font-semibold text-gold">404</p>
        <h1 className="mt-2 font-heading text-2xl font-semibold">Page not found</h1>
        <p className="mt-1 text-sm text-muted-foreground">It may have been removed, or you may not have access to it.</p>
        <Link href="/" className={buttonVariants({ className: "mt-5" })}>Back to home</Link>
      </div>
    </main>
  );
}
