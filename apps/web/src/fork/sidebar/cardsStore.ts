import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";

import { resolveStorage } from "../../lib/storage";
import type { CardColor } from "./cards.logic";

interface CardsState {
  /** Card id (an area's path, or a project's key) → its tint. */
  colors: Record<string, CardColor>;
  /** Area cards the user closed. */
  collapsed: Record<string, true>;
  setColor: (cardId: string, color: CardColor | null) => void;
  toggle: (cardId: string) => void;
}

export const useSidebarCardsStore = create<CardsState>()(
  persist(
    (set) => ({
      colors: {},
      collapsed: {},
      setColor: (cardId, color) =>
        set((state) => {
          const colors = { ...state.colors };
          if (color === null) delete colors[cardId];
          else colors[cardId] = color;
          return { colors };
        }),
      toggle: (cardId) =>
        set((state) => {
          const collapsed = { ...state.collapsed };
          if (collapsed[cardId]) delete collapsed[cardId];
          else collapsed[cardId] = true;
          return { collapsed };
        }),
    }),
    {
      name: "t3code:fork-sidebar-cards:v1",
      storage: createJSONStorage(() =>
        resolveStorage(typeof window !== "undefined" ? window.localStorage : undefined),
      ),
      partialize: (state) => ({ colors: state.colors, collapsed: state.collapsed }),
    },
  ),
);
