/**
 * The work session: projects the user pulls to the top of the sidebar while working on them.
 * Each project keeps its folder and space, so ending the session puts it back where it was.
 */

/** Puts a project in the session before another one, or last. Moving one already there reorders it. */
export function placeInSession(
  keys: readonly string[],
  projectKey: string,
  beforeKey: string | null = null,
): string[] {
  const rest = keys.filter((key) => key !== projectKey);
  const index = beforeKey === null ? -1 : rest.indexOf(beforeKey);
  if (index < 0) return [...rest, projectKey];
  return [...rest.slice(0, index), projectKey, ...rest.slice(index)];
}

/**
 * The session's project folders, in session order and from every space, and the folders the
 * active space still shows below it.
 */
export function splitSessionFolders<
  TFolder extends { readonly group: { readonly projectKey: string } },
>(
  allFolders: readonly TFolder[],
  spaceFolders: readonly TFolder[],
  sessionKeys: readonly string[],
): { readonly session: TFolder[]; readonly rest: TFolder[] } {
  if (sessionKeys.length === 0) return { session: [], rest: [...spaceFolders] };
  const inSession = new Set(sessionKeys);
  const byKey = new Map(allFolders.map((folder) => [folder.group.projectKey, folder] as const));
  return {
    session: sessionKeys.flatMap((key) => {
      const folder = byKey.get(key);
      return folder ? [folder] : [];
    }),
    rest: spaceFolders.filter((folder) => !inSession.has(folder.group.projectKey)),
  };
}

/** "25m", "1h 05m": how long the session has been running. */
export function formatSessionLength(startedAt: string | null, now: number): string | null {
  if (startedAt === null) return null;
  const minutes = Math.max(0, Math.floor((now - Date.parse(startedAt)) / 60_000));
  if (Number.isNaN(minutes)) return null;
  if (minutes < 60) return `${minutes}m`;
  return `${Math.floor(minutes / 60)}h ${String(minutes % 60).padStart(2, "0")}m`;
}
