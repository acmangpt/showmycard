import { create } from "zustand";
import type { SummaryRange } from "@/lib/cards/summary";

type SummaryUiState = {
  range: SummaryRange;
  setRange: (range: SummaryRange) => void;
};

export const useSummaryUi = create<SummaryUiState>((set) => ({
  range: "today",
  setRange: (range) => set({ range }),
}));
