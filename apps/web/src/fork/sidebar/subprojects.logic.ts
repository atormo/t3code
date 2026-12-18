/**
 * Subprojects: a project shown inside another one, such as plastick/clients/method inside
 * plastick. Each is a T3 Code project of its own; the link only changes where the sidebar
 * draws it. Links use physical project keys, so they survive changes to repository grouping.
 */

/** Child physical project key → parent physical project key. */
export type SubprojectLinks = Readonly<Record<string, string>>;

interface LinkableFolder {
  readonly group: {
    readonly projectKey: string;
    readonly memberProjects: readonly { readonly physicalProjectKey: string }[];
  };
}

/**
 * Which sidebar folder sits inside which, by folder key. One level only: a folder that is a
 * subproject cannot hold subprojects, and a link to a missing or the same folder is ignored.
 */
export function resolveSubprojectParents(
  folders: readonly LinkableFolder[],
  links: SubprojectLinks,
): ReadonlyMap<string, string> {
  const folderKeyByPhysical = new Map<string, string>();
  for (const folder of folders) {
    for (const member of folder.group.memberProjects) {
      folderKeyByPhysical.set(member.physicalProjectKey, folder.group.projectKey);
    }
  }
  const parents = new Map<string, string>();
  for (const [childPhysical, parentPhysical] of Object.entries(links)) {
    const child = folderKeyByPhysical.get(childPhysical);
    const parent = folderKeyByPhysical.get(parentPhysical);
    if (child === undefined || parent === undefined || child === parent) continue;
    parents.set(child, parent);
  }
  for (const [child, parent] of parents) {
    if (parents.has(parent)) parents.delete(child);
  }
  return parents;
}

/** A folder's subprojects, in list order, leaving out those drawn in the session. */
export function subprojectsOf<TFolder extends LinkableFolder>(
  parentKey: string,
  folders: readonly TFolder[],
  parents: ReadonlyMap<string, string>,
  sessionKeys: readonly string[],
): TFolder[] {
  return folders.filter(
    (folder) =>
      parents.get(folder.group.projectKey) === parentKey &&
      !sessionKeys.includes(folder.group.projectKey),
  );
}

/** Folders drawn at the top level of the list: everything that is not a subproject. */
export function withoutSubprojects<TFolder extends LinkableFolder>(
  folders: readonly TFolder[],
  parents: ReadonlyMap<string, string>,
): TFolder[] {
  return folders.filter((folder) => !parents.has(folder.group.projectKey));
}
