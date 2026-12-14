import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { CardForm } from "@/components/card-form";
import { nextCode } from "@/lib/cards/logic";
import { useCards, useLoadInventory } from "@/lib/cards/store";

export const Route = createFileRoute("/add")({
  head: () => ({
    meta: [{ title: "New card · ShowMyCard" }],
  }),
  component: AddPage,
});

function AddPage() {
  useLoadInventory();
  const navigate = useNavigate();
  const status = useCards((state) => state.status);
  const cards = useCards((state) => state.cards);

  if (status !== "ready") {
    return (
      <div className="h-dvh bg-bg text-fg">
        <div className="mx-auto w-full max-w-3xl px-4 pt-header">
          <h1 className="py-4 text-base font-semibold">New card</h1>
          <div className="mx-auto mt-4 aspect-card animate-pulse rounded-xl bg-elevated" />
        </div>
      </div>
    );
  }

  return (
    <CardForm
      title="New card"
      submitLabel="Save card"
      existingPhotoId={null}
      autoIdentify
      initial={{
        code: nextCode(cards.map((card) => card.code)),
        name: "",
        set: "",
        number: "",
        grade: "Raw",
        cost: 0,
        ask: 0,
        floor: 0,
        notes: "",
        sold: false,
      }}
      onCancel={() => {
        void navigate({ to: "/" });
      }}
      onSaved={() => {
        void navigate({ to: "/", replace: true });
      }}
    />
  );
}
