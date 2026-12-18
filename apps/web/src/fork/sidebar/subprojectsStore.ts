import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";

import { resolveStorage } from "../../lib/storage";
import type { SubprojectLinks } from "./subprojects.logic";

interface SubprojectsState {
  links: SubprojectLinks;
  link: (childPhysicalKey: string, parentPhysicalKey: string) => void;
  unlink: (childPhysicalKeys: readonly string[]) => void;
}

/** Which project the sidebar draws inside which. */
export const useSubprojectsStore = create<SubprojectsState>()(
  persist(
    (set) => ({
      links: {},
      link: (child, parent) => set((state) => ({ links: { ...state.links, [child]: parent } })),
      unlink: (children) =>
        set((state) => {
          const links = { ...state.links };
          for (const child of children) delete links[child];
          return { links };
        }),
    }),
    {
      name: "t3code:fork-subprojects:v1",
      storage: createJSONStorage(() =>
        resolveStorage(typeof window !== "undefined" ? window.localStorage : undefined),
      ),
      partialize: (state) => ({ links: state.links }),
    },
  ),
);
