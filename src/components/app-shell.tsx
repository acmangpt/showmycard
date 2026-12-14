import { Link } from "@tanstack/react-router";
import { ChevronLeft } from "lucide-react";
import type { ReactNode } from "react";

export function AppShell({ header, children }: { header: ReactNode; children: ReactNode }) {
  return (
    <div className="shell h-dvh bg-bg text-fg">
      <div className="shell-frame relative mx-auto flex h-dvh w-full max-w-3xl flex-col">
        {header}
        <div className="shell-scroll flex min-h-0 flex-1 flex-col overflow-y-auto">{children}</div>
      </div>
    </div>
  );
}

export function PageHeader({
  title,
  actions,
  children,
  back,
}: {
  title: string;
  actions?: ReactNode;
  children?: ReactNode;
  back?: boolean;
}) {
  return (
    <header className="shrink-0 border-b border-border bg-bg pt-header">
      <div className="flex items-center justify-between gap-2 px-4 pt-3">
        <div className="min-w-0">
          {back ? (
            <Link to="/" className="flex h-8 items-center gap-0.5 text-sm font-medium text-primary">
              <ChevronLeft className="size-5" aria-hidden="true" />
              Cards
            </Link>
          ) : (
            <p className="text-sm font-semibold text-primary">ShowMyCard</p>
          )}
          <h1 className="truncate text-lg font-semibold tracking-tight text-fg">{title}</h1>
        </div>
        {actions ? <div className="flex shrink-0 items-center gap-1">{actions}</div> : null}
      </div>
      {children ? <div className="mt-3 flex flex-col gap-3 px-4 pb-3">{children}</div> : <div className="h-3" />}
    </header>
  );
}