import { createFileRoute } from "@tanstack/react-router";
import { InventoryScreen } from "@/components/inventory-screen";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [{ title: "Cards · ShowMyCard" }],
  }),
  component: InventoryScreen,
});
