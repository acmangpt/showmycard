import { createFileRoute } from "@tanstack/react-router";
import { SummaryScreen } from "@/components/summary-screen";

export const Route = createFileRoute("/summary")({
  head: () => ({ meta: [{ title: "Summary · ShowMyCard" }] }),
  component: SummaryScreen,
});
