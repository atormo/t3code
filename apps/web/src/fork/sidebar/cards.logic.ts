/**
 * Sidebar cards. The sidebar mirrors ~/dev: a folder there that holds projects but is not one
 * itself (~/dev/tormo.at with web, liftwerk…) is an area, drawn as a card holding them. A
 * project with subprojects (plastick) is a card too. The user can tint each card.
 */

export const CARD_COLORS = [
  { id: "gray", label: "Gray", hex: "#9ca3af" },
  { id: "red", label: "Red", hex: "#f87171" },
  { id: "orange", label: "Orange", hex: "#fb923c" },
  { id: "amber", label: "Amber", hex: "#fbbf24" },
  { id: "green", label: "Green", hex: "#4ade80" },
  { id: "teal", label: "Teal", hex: "#2dd4bf" },
  { id: "blue", label: "Blue", hex: "#60a5fa" },
  { id: "violet", label: "Violet", hex: "#a78bfa" },
  { id: "pink", label: "Pink", hex: "#f472b6" },
] as const;
export type CardColor = (typeof CARD_COLORS)[number]["id"];

export function cardColorHex(color: string | undefined): string | null {
  return CARD_COLORS.find((candidate) => candidate.id === color)?.hex ?? null;
}

function trimSlash(path: string): string {
  return path.replace(/[\\/]+$/, "");
}

/**
 * The area folder a project sits in, or null. `projectsRoot` is ~/dev; the area is the first
 * folder below it, when the project is deeper and that folder is not a project itself.
 */
export function areaOf(
  workspaceRoot: string,
  projectsRoot: string | null,
  projectRoots: ReadonlySet<string>,
): string | null {
  if (projectsRoot === null) return null;
  const root = trimSlash(projectsRoot);
  const path = trimSlash(workspaceRoot);
  if (!path.startsWith(`${root}/`)) return null;
  const parts = path.slice(root.length + 1).split("/");
  if (parts.length < 2) return null;
  const area = `${root}/${parts[0]}`;
  return projectRoots.has(area) ? null : area;
}

export type CardEntry<TFolder> =
  | { readonly kind: "folder"; readonly folder: TFolder }
  | { readonly kind: "area"; readonly area: string; readonly folders: TFolder[] };

/**
 * Groups a list of folders into area cards, in list order: each area sits where its first
 * project was, holding all of its projects; projects outside any area stay as they are.
 */
export function groupIntoAreas<TFolder>(
  folders: readonly TFolder[],
  areaOfFolder: (folder: TFolder) => string | null,
): CardEntry<TFolder>[] {
  const entries: CardEntry<TFolder>[] = [];
  const byArea = new Map<string, TFolder[]>();
  for (const folder of folders) {
    const area = areaOfFolder(folder);
    if (area === null) {
      entries.push({ kind: "folder", folder });
      continue;
    }
    const list = byArea.get(area);
    if (list) {
      list.push(folder);
      continue;
    }
    const created = [folder];
    byArea.set(area, created);
    entries.push({ kind: "area", area, folders: created });
  }
  return entries;
}

export function areaName(area: string): string {
  return area.slice(area.lastIndexOf("/") + 1);
}
