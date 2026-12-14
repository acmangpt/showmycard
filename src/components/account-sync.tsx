import { useRouter } from "@tanstack/react-router";
import { useEffect, useRef } from "react";
import { switchInventoryUser } from "@/lib/cards/store";
import { startAccountSync } from "@/lib/cards/sync";

export function AccountSync({ userId }: { userId: string }) {
  const router = useRouter();
  const seen = useRef<string | null>(null);
  if (seen.current !== userId) {
    seen.current = userId;
    switchInventoryUser(userId);
  }
  useEffect(() => startAccountSync(userId), [userId]);
  useEffect(() => {
    void router.preloadRoute({ to: "/add" });
    void router.preloadRoute({ to: "/booth", search: { start: "bundle" } });
    void router.preloadRoute({ to: "/booth", search: { start: "trade" } });
    void router.preloadRoute({ to: "/summary" });
    void router.preloadRoute({ to: "/studio", search: { card: "" } });
    void router.preloadRoute({ to: "/cards/$id", params: { id: "ready" }, search: { edit: false } });
  }, [router]);
  return null;
}