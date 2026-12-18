import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";

import { resolveStorage } from "../../lib/storage";
import { placeInSession } from "./session.logic";

interface SidebarSessionState {
  /** Project keys, in the order the session shows them. */
  projectKeys: string[];
  /** When the first project went in; cleared when the session ends. */
  startedAt: string | null;
  collapsed: boolean;
  /** The project list below the session is folded away. */
  projectsCollapsed: boolean;
  add: (projectKey: string, beforeKey?: string | null) => void;
  remove: (projectKey: string) => void;
  end: () => void;
  setCollapsed: (collapsed: boolean) => void;
  setProjectsCollapsed: (projectsCollapsed: boolean) => void;
}

/** The work session at the top of the boring sidebar. */
export const useSidebarSessionStore = create<SidebarSessionState>()(
  persist(
    (set) => ({
      projectKeys: [],
      startedAt: null,
      collapsed: false,
      projectsCollapsed: false,
      add: (projectKey, beforeKey = null) =>
        set((state) => ({
          projectKeys: placeInSession(state.projectKeys, projectKey, beforeKey),
          startedAt: state.startedAt ?? new Date().toISOString(),
          collapsed: false,
        })),
      remove: (projectKey) =>
        set((state) => {
          const projectKeys = state.projectKeys.filter((key) => key !== projectKey);
          return { projectKeys, startedAt: projectKeys.length === 0 ? null : state.startedAt };
        }),
      end: () => set({ projectKeys: [], startedAt: null }),
      setCollapsed: (collapsed) => set({ collapsed }),
      setProjectsCollapsed: (projectsCollapsed) => set({ projectsCollapsed }),
    }),
    {
      name: "t3code:fork-sidebar-session:v1",
      storage: createJSONStorage(() =>
        resolveStorage(typeof window !== "undefined" ? window.localStorage : undefined),
      ),
      partialize: (state) => ({
        projectKeys: state.projectKeys,
        startedAt: state.startedAt,
        collapsed: state.collapsed,
        projectsCollapsed: state.projectsCollapsed,
      }),
    },
  ),
);
