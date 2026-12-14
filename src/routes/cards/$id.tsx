import { createFileRoute, stripSearchParams } from "@tanstack/react-router";
import { CardScreen } from "@/components/card-screen";

export const Route = createFileRoute("/cards/$id")({
  validateSearch: (search: Record<string, unknown>) => ({
    edit: search.edit === true || search.edit === "true" || search.edit === 1 || search.edit === "1",
  }),
  search: {
    middlewares: [stripSearchParams({ edit: false })],
  },
  head: () => ({ meta: [{ title: "Card · ShowMyCard" }] }),
  component: CardRoute,
});

function CardRoute() {
  const { id } = Route.useParams();
  const { edit } = Route.useSearch();
  return <CardScreen id={id} edit={edit} />;
}
