import { create } from "zustand";
import type { SortDir, SortKey, StatusFilter } from "@/lib/cards/logic";

export type InventoryView = "list" | "sheet";
export type SheetColumns = 2 | 3 | 4;
export type SheetSortKey = "code" | "price";

type InventoryUiState = {
  query: string;
  filter: StatusFilter;
  sortKey: SortKey;
  sortDir: SortDir;
  view: InventoryView;
  sheetColumns: SheetColumns;
  sheetHideSold: boolean;
  sheetSortKey: SheetSortKey;
  sheetSortDir: SortDir;
  setQuery: (query: string) => void;
  setFilter: (filter: StatusFilter) => void;
  setSortKey: (sortKey: SortKey) => void;
  toggleDir: () => void;
  clearFilters: () => void;
  setView: (view: InventoryView) => void;
  setSheetColumns: (columns: SheetColumns) => void;
  setSheetHideSold: (hide: boolean) => void;
  setSheetSortKey: (key: SheetSortKey) => void;
  toggleSheetDir: () => void;
};

export const useInventoryUi = create<InventoryUiState>((set) => ({
  query: "",
  filter: "all",
  sortKey: "code",
  sortDir: "asc",
  view: "list",
  sheetColumns: 2,
  sheetHideSold: true,
  sheetSortKey: "code",
  sheetSortDir: "asc",
  setQuery: (query) => set({ query }),
  setFilter: (filter) => set({ filter }),
  setSortKey: (sortKey) => set({ sortKey }),
  toggleDir: () => set((state) => ({ sortDir: state.sortDir === "asc" ? "desc" : "asc" })),
  clearFilters: () => set({ query: "", filter: "all" }),
  setView: (view) => set({ view }),
  setSheetColumns: (sheetColumns) => set({ sheetColumns }),
  setSheetHideSold: (sheetHideSold) => set({ sheetHideSold }),
  setSheetSortKey: (sheetSortKey) => set({ sheetSortKey }),
  toggleSheetDir: () =>
    set((state) => ({ sheetSortDir: state.sheetSortDir === "asc" ? "desc" : "asc" })),
}));
