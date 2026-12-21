import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";

import { resolveStorage } from "../../lib/storage";

const DAY_MS = 24 * 60 * 60 * 1000;

interface InProgressState {
  /** When × was pressed on a chat, by thread key. */
  dismissed: Record<string, number>;
  collapsed: boolean;
  dismiss: (key: string) => void;
  setCollapsed: (collapsed: boolean) => void;
}

export const useInProgressStore = create<InProgressState>()(
  persist(
    (set) => ({
      dismissed: {},
      collapsed: false,
      dismiss: (key) =>
        set((state) => {
          const now = Date.now();
          // Old dismissals no longer hide anything; drop them so the store stays small.
          const kept = Object.fromEntries(
            Object.entries(state.dismissed).filter(([, at]) => now - at < DAY_MS),
          );
          return { dismissed: { ...kept, [key]: now } };
        }),
      setCollapsed: (collapsed) => set({ collapsed }),
    }),
    {
      name: "t3code:fork-in-progress:v1",
      storage: createJSONStorage(() =>
        resolveStorage(typeof window !== "undefined" ? window.localStorage : undefined),
      ),
      partialize: (state) => ({ dismissed: state.dismissed, collapsed: state.collapsed }),
    },
  ),
);
