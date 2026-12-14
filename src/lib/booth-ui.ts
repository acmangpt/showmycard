import { create } from "zustand";

type BoothUi = {
  query: string;
  showSold: boolean;
  cartIds: string[];
  bundleFromList: boolean;
  setQuery: (query: string) => void;
  setShowSold: (showSold: boolean) => void;
  addToCart: (id: string) => void;
  removeFromCart: (id: string) => void;
  setCart: (ids: string[]) => void;
  clearCart: () => void;
  setBundleFromList: (value: boolean) => void;
};

export const useBoothUi = create<BoothUi>((set) => ({
  query: "",
  showSold: false,
  cartIds: [],
  bundleFromList: false,
  setQuery: (query) => set({ query }),
  setShowSold: (showSold) => set({ showSold }),
  addToCart: (id) =>
    set((state) => ({ cartIds: state.cartIds.includes(id) ? state.cartIds : [...state.cartIds, id] })),
  removeFromCart: (id) => set((state) => ({ cartIds: state.cartIds.filter((item) => item !== id) })),
  setCart: (ids) => set({ cartIds: [...new Set(ids)] }),
  clearCart: () => set({ cartIds: [] }),
  setBundleFromList: (bundleFromList) => set({ bundleFromList }),
}));
