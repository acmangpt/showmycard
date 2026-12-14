import { createRootRoute, HeadContent, Navigate, Outlet, Scripts, useRouterState } from "@tanstack/react-router";
import { type ReactNode } from "react";
import { Toaster } from "sonner";
import { AccountSync } from "@/components/account-sync";
import { PreviewHostBridge } from "@/components/preview-host-bridge";
import { ShellCache } from "@/components/shell-cache";
import { AuthProvider } from "@/lib/auth/provider";
import { useCurrentUserState } from "@/lib/auth/use-current-user";
import appCss from "../styles.css?url";

const APP_NAME = "ShowMyCard";

export const Route = createRootRoute({
  head: () => ({
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1, viewport-fit=cover" },
      { title: APP_NAME },
      { name: "description", content: "Booth inventory for a trading card seller. Prices in SGD, saved to your account." },
      { name: "theme-color", content: "#090c0b" },
    ],
    links: [
      { rel: "icon", type: "image/svg+xml", href: "/favicon.svg" },
      { rel: "stylesheet", href: appCss },
      { rel: "manifest", href: "/__grok/manifest.webmanifest" },
      { rel: "apple-touch-icon", href: "/__grok/icon-180.png" },
    ],
  }),
  component: () => (
    <html lang="en" className="antialiased" suppressHydrationWarning>
      <head>
        <HeadContent />
      </head>
      <body>
        <PreviewHostBridge />
        <ShellCache />
        <AuthProvider>
          <AccountBoundary>
            <Outlet />
          </AccountBoundary>
        </AuthProvider>
        <Toaster
          theme="dark"
          position="top-center"
          offset={16}
          toastOptions={{
            style: {
              background: "var(--color-elevated)",
              color: "var(--color-fg)",
              border: "1px solid var(--color-border)",
            },
          }}
        />
        <Scripts />
      </body>
    </html>
  ),
});

function AccountBoundary({ children }: { children: ReactNode }) {
  const pathname = useRouterState({ select: (state) => state.location.pathname });
  if (pathname === "/login" || pathname.startsWith("/api/") || pathname.startsWith("/auth/")) return children;
  return <RequireAccount>{children}</RequireAccount>;
}

function RequireAccount({ children }: { children: ReactNode }) {
  const { user, isPending } = useCurrentUserState();
  if (isPending) return <BootScreen />;
  if (!user) return <Navigate to="/login" search={{ mode: "in" }} />;
  return (
    <>
      <AccountSync userId={user.id} />
      {children}
    </>
  );
}

function BootScreen() {
  return (
    <main className="grid min-h-dvh place-items-center bg-bg text-fg">
      <p className="text-sm font-semibold text-primary">ShowMyCard</p>
    </main>
  );
}

