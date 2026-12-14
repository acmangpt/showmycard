import type { LucideIcon } from "lucide-react";
import { AppShell, PageHeader } from "@/components/app-shell";

export function ComingSoon({ title, body, icon: Icon }: { title: string; body: string; icon: LucideIcon }) {
  return (
    <AppShell header={<PageHeader title={title} />}>
      <div className="flex flex-1 flex-col items-center justify-center px-8 pb-10 text-center">
        <div className="mb-5 flex size-16 items-center justify-center rounded-xl bg-elevated shadow-card">
          <Icon className="size-7 text-primary" strokeWidth={1.75} aria-hidden="true" />
        </div>
        <p className="text-lg font-semibold tracking-tight">Coming soon</p>
        <p className="mt-2 max-w-xs text-sm leading-normal text-pretty text-muted">{body}</p>
      </div>
    </AppShell>
  );
}
