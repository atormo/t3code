import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";

import { resolveStorage } from "../../lib/storage";

interface ProjectListState {
  /** The whole project list is folded away under its header. */
  collapsed: boolean;
  setCollapsed: (collapsed: boolean) => void;
}

export const useProjectListStore = create<ProjectListState>()(
  persist(
    (set) => ({
      collapsed: false,
      setCollapsed: (collapsed) => set({ collapsed }),
    }),
    {
      name: "t3code:fork-project-list:v1",
      storage: createJSONStorage(() =>
        resolveStorage(typeof window !== "undefined" ? window.localStorage : undefined),
      ),
      partialize: (state) => ({ collapsed: state.collapsed }),
    },
  ),
);
