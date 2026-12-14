import { createFileRoute, Navigate, stripSearchParams, useNavigate } from "@tanstack/react-router";
import { useState, type FormEvent } from "react";
import { authClient, GROK_PROVIDERS, signIn } from "@/lib/auth/client";
import { useCurrentUserState } from "@/lib/auth/use-current-user";
import { clearSignedOut, readSignedOut } from "@/lib/signed-out";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export const Route = createFileRoute("/login")({
  validateSearch: (search: Record<string, unknown>): { mode: "in" | "up" } => ({
    mode: search.mode === "up" ? "up" : "in",
  }),
  search: {
    middlewares: [stripSearchParams({ mode: "in" })],
  },
  head: ({ match }) => ({
    meta: [
      {
        title:
          match.search.mode === "up" ? "Create your account · ShowMyCard" : "Sign in · ShowMyCard",
      },
    ],
  }),
  component: LoginPage,
});

function LoginPage() {
  const { user, isPending } = useCurrentUserState();
  const { mode } = Route.useSearch();
  const navigate = useNavigate();
  const creating = mode === "up";
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  if (!isPending && user && !readSignedOut()) return <Navigate to="/" />;

  async function onEmail(event: FormEvent) {
    event.preventDefault();
    setError("");
    if (password.length < 8) {
      setError("Use at least 8 characters.");
      return;
    }
    setBusy(true);
    try {
      if (creating) {
        const result = await authClient.signUp.email({
          email: email.trim(),
          password,
          name: name.trim() || email.trim().split("@")[0] || "Seller",
          callbackURL: "/",
        });
        if (result.error) throw new Error(result.error.message ?? "Could not create the account.");
        if (!result.data?.user) throw new Error("Could not create the account.");
      } else {
        const result = await authClient.signIn.email({
          email: email.trim(),
          password,
          callbackURL: "/",
        });
        if (result.error) throw new Error(result.error.message ?? "Could not sign in.");
        if (!result.data?.user) throw new Error("Could not sign in.");
      }
      // The 200 already created the session. Drop the signed-out flag before
      // the session check, or a leftover marker deletes that session.
      clearSignedOut();
      const session = await authClient.getSession();
      if (!session.data?.user) throw new Error(creating ? "Could not create the account." : "Could not sign in.");
      await navigate({ to: "/" });
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Could not sign in.");
      setBusy(false);
    }
  }

  return (
    <main className="grid min-h-dvh place-items-center bg-bg px-4 py-10 text-fg">
      <div className="w-full max-w-sm">
        <p className="text-sm font-semibold text-primary">ShowMyCard</p>
        <h1 className="mt-1 text-2xl font-semibold tracking-tight">{creating ? "Create your account" : "Sign in"}</h1>
        <p className="mt-2 text-sm text-muted">Save your cards and sales to your account</p>
        <div className="mt-6 flex flex-col gap-2">
          {GROK_PROVIDERS.map((provider) => (
            <Button
              key={provider.providerId}
              variant="secondary"
              className="h-12 w-full"
              onClick={() => {
                setError("");
                void signIn(provider.providerId, { callbackURL: "/" }).catch((caught: unknown) => {
                  setError(caught instanceof Error ? caught.message : "Could not sign in.");
                });
              }}
            >
              Continue with {provider.label}
            </Button>
          ))}
        </div>
        <p className="my-4 text-center text-xs text-subtle">or</p>
        <form className="flex flex-col gap-3" onSubmit={(event) => void onEmail(event)}>
          {creating ? (
            <label className="block text-sm font-medium">
              Name
              <Input value={name} onChange={(event) => setName(event.target.value)} autoComplete="name" className="mt-1.5" />
            </label>
          ) : null}
          <label className="block text-sm font-medium">
            Email
            <Input
              type="email"
              required
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              autoComplete="email"
              className="mt-1.5"
            />
          </label>
          <label className="block text-sm font-medium">
            Password
            <Input
              type="password"
              required
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              autoComplete={creating ? "new-password" : "current-password"}
              className="mt-1.5"
            />
          </label>
          {error ? <p className="text-sm text-danger">{error}</p> : null}
          <Button type="submit" className="h-12 w-full" disabled={busy}>
            {busy ? "Please wait…" : creating ? "Create account" : "Sign in with email"}
          </Button>
        </form>
        <button
          type="button"
          className="mt-4 w-full text-center text-sm font-medium text-primary"
          onClick={() => {
            setError("");
            void navigate({ to: "/login", search: { mode: creating ? "in" : "up" } });
          }}
        >
          {creating ? "Already have an account? Sign in" : "Need an account? Sign up"}
        </button>
        <p className="mt-4 text-center text-xs text-subtle">Password reset by email isn't available. Use Google or X if you forget it.</p>
      </div>
    </main>
  );
}
