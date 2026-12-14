import { createFileRoute } from "@tanstack/react-router";
import { ImportScreen } from "@/components/import-screen";

export const Route = createFileRoute("/import")({
  head: () => ({ meta: [{ title: "Import cards · ShowMyCard" }] }),
  component: ImportScreen,
});
