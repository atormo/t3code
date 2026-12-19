import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";

import { resolveStorage } from "../../lib/storage";
import type { SidebarTab } from "./tabs.logic";

interface ProjectListState {
  /** The whole project list is folded away under its header. */
  collapsed: boolean;
  /** The tab on show: Projects or Admin. */
  tab: SidebarTab;
  /** Tabs picked by hand, by sidebar folder key. */
  placement: Record<string, SidebarTab>;
  setCollapsed: (collapsed: boolean) => void;
  setTab: (tab: SidebarTab) => void;
  place: (projectKey: string, tab: SidebarTab) => void;
}

export const useProjectListStore = create<ProjectListState>()(
  persist(
    (set) => ({
      collapsed: false,
      tab: "projects",
      placement: {},
      setCollapsed: (collapsed) => set({ collapsed }),
      setTab: (tab) => set({ tab, collapsed: false }),
      place: (projectKey, tab) =>
        set((state) => ({ placement: { ...state.placement, [projectKey]: tab } })),
    }),
    {
      name: "t3code:fork-project-list:v1",
      storage: createJSONStorage(() =>
        resolveStorage(typeof window !== "undefined" ? window.localStorage : undefined),
      ),
      partialize: (state) => ({
        collapsed: state.collapsed,
        tab: state.tab,
        placement: state.placement,
      }),
    },
  ),
);
