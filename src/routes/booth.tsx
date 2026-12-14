import { createFileRoute } from "@tanstack/react-router";
import { BoothScreen } from "@/components/booth-screen";

export const Route = createFileRoute("/booth")({
  validateSearch: (search: Record<string, unknown>): { start: "" | "bundle" | "trade" } => ({
    start: search.start === "bundle" || search.start === "trade" ? search.start : "",
  }),
  head: () => ({ meta: [{ title: "Cards · ShowMyCard" }] }),
  component: BoothRoute,
});

function BoothRoute() {
  const { start } = Route.useSearch();
  return <BoothScreen start={start === "bundle" || start === "trade" ? start : null} />;
}