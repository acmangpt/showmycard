import { Link } from "@tanstack/react-router";
import { AppShell, PageHeader } from "@/components/app-shell";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export function NotFound() {
  return (
    <AppShell header={<PageHeader title="Not found" />}>
      <div className="flex flex-1 flex-col items-center justify-center px-8 text-center">
        <p className="text-lg font-semibold">That page is not in ShowMyCard.</p>
        <Link to="/" className={cn(buttonVariants(), "mt-6")}>
          Back to inventory
        </Link>
      </div>
    </AppShell>
  );
}
