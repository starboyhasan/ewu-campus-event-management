import { env } from "@/lib/env";

export function SiteFooter() {
  return (
    <footer className="border-t bg-background/60 py-5 text-center text-xs text-muted-foreground">
      <p>
        CSE302 Database Systems — East West University ·{" "}
        <a href={env.githubUrl} target="_blank" rel="noreferrer" className="font-medium text-foreground underline-offset-4 hover:underline">
          GitHub repository
        </a>
      </p>
    </footer>
  );
}
