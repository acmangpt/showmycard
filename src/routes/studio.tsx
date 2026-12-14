import { createFileRoute } from "@tanstack/react-router";
import { StudioScreen } from "@/components/studio-screen";

export const Route = createFileRoute("/studio")({
  validateSearch: (search: Record<string, unknown>) => ({
    card: typeof search.card === "string" ? search.card : "",
  }),
  head: () => ({ meta: [{ title: "Make a photo · ShowMyCard" }] }),
  component: StudioRoute,
});

function StudioRoute() {
  const { card } = Route.useSearch();
  return <StudioScreen initialCardId={card || null} />;
}