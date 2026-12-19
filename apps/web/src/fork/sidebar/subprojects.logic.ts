/**
 * Subprojects: a project drawn inside another one. A project whose folder sits inside another
 * project's folder (plastick/clients/method inside plastick) is its subproject on its own; the
 * user can also link one by hand, or keep one apart. Each is still a T3 Code project of its
 * own. Keys are physical project keys, so they survive changes to repository grouping.
 */

/** Child physical project key → parent physical project key, set by "New subproject…". */
export type SubprojectLinks = Readonly<Record<string, string>>;

interface NestableFolder {
  readonly group: {
    readonly projectKey: string;
    readonly environmentId: string;
    readonly workspaceRoot: string;
    readonly isScratch?: boolean | undefined;
    readonly memberProjects: readonly { readonly physicalProjectKey: string }[];
  };
}

function normalizeRoot(root: string): string {
  return root.replace(/[\\/]+$/, "");
}

function isInside(child: string, parent: string): boolean {
  const c = normalizeRoot(child);
  const p = normalizeRoot(parent);
  return c.length > p.length && (c.startsWith(`${p}/`) || c.startsWith(`${p}\\`));
}

/**
 * Which sidebar folder sits inside which, by folder key. One level only: a subproject cannot
 * hold subprojects, so a folder deeper down hangs from the nearest top-level ancestor.
 * `separate` lists physical keys the user keeps apart.
 */
export function resolveSubprojectParents(
  folders: readonly NestableFolder[],
  links: SubprojectLinks,
  separate: readonly string[] = [],
): ReadonlyMap<string, string> {
  const apart = new Set(separate);
  const folderKeyByPhysical = new Map<string, string>();
  for (const folder of folders) {
    for (const member of folder.group.memberProjects) {
      folderKeyByPhysical.set(member.physicalProjectKey, folder.group.projectKey);
    }
  }
  const isApart = (folder: NestableFolder) =>
    folder.group.memberProjects.some((member) => apart.has(member.physicalProjectKey));
  const parents = new Map<string, string>();

  // Links set by hand win over folder nesting.
  for (const [childPhysical, parentPhysical] of Object.entries(links)) {
    const child = folderKeyByPhysical.get(childPhysical);
    const parent = folderKeyByPhysical.get(parentPhysical);
    if (child === undefined || parent === undefined || child === parent) continue;
    parents.set(child, parent);
  }

  // Shallow folders first, so every candidate parent is already known to be top-level or not.
  const nestable = folders
    .filter((folder) => !folder.group.isScratch)
    .toSorted((a, b) => a.group.workspaceRoot.length - b.group.workspaceRoot.length);
  for (const folder of nestable) {
    const key = folder.group.projectKey;
    if (parents.has(key) || isApart(folder)) continue;
    let best: NestableFolder | null = null;
    for (const candidate of nestable) {
      if (
        candidate.group.projectKey === key ||
        candidate.group.environmentId !== folder.group.environmentId ||
        parents.has(candidate.group.projectKey) ||
        !isInside(folder.group.workspaceRoot, candidate.group.workspaceRoot)
      ) {
        continue;
      }
      if (best === null || candidate.group.workspaceRoot.length > best.group.workspaceRoot.length) {
        best = candidate;
      }
    }
    if (best !== null) parents.set(key, best.group.projectKey);
  }

  // A hand link can point at a folder that is itself a subproject; keep one level.
  for (const [child, parent] of parents) {
    if (parents.has(parent)) parents.delete(child);
  }
  return parents;
}

/** A folder's subprojects, in list order. */
export function subprojectsOf<TFolder extends NestableFolder>(
  parentKey: string,
  folders: readonly TFolder[],
  parents: ReadonlyMap<string, string>,
): TFolder[] {
  return folders.filter((folder) => parents.get(folder.group.projectKey) === parentKey);
}

/** Folders drawn at the top level of the list: everything that is not a subproject. */
export function withoutSubprojects<TFolder extends NestableFolder>(
  folders: readonly TFolder[],
  parents: ReadonlyMap<string, string>,
): TFolder[] {
  return folders.filter((folder) => !parents.has(folder.group.projectKey));
}

/** A parked subproject leaves its parent, so it shows only under Parked. */
export function detachParkedSubprojects(
  parents: ReadonlyMap<string, string>,
  isParked: (projectKey: string) => boolean,
): ReadonlyMap<string, string> {
  return new Map([...parents].filter(([child]) => !isParked(child)));
}
