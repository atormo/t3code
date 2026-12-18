import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";

import { resolveStorage } from "../../lib/storage";
import type { SubprojectLinks } from "./subprojects.logic";

interface SubprojectsState {
  links: SubprojectLinks;
  /** Physical keys of projects shown on their own even though their folder is inside another. */
  separate: string[];
  link: (childPhysicalKey: string, parentPhysicalKey: string) => void;
  /** Shows these projects on their own. */
  keepApart: (physicalKeys: readonly string[]) => void;
}

/** Which project the sidebar draws inside which. */
export const useSubprojectsStore = create<SubprojectsState>()(
  persist(
    (set) => ({
      links: {},
      separate: [],
      link: (child, parent) =>
        set((state) => ({
          links: { ...state.links, [child]: parent },
          separate: state.separate.filter((key) => key !== child),
        })),
      keepApart: (keys) =>
        set((state) => {
          const links = { ...state.links };
          for (const key of keys) delete links[key];
          return { links, separate: [...new Set([...state.separate, ...keys])] };
        }),
    }),
    {
      name: "t3code:fork-subprojects:v1",
      storage: createJSONStorage(() =>
        resolveStorage(typeof window !== "undefined" ? window.localStorage : undefined),
      ),
      partialize: (state) => ({ links: state.links, separate: state.separate }),
    },
  ),
);
