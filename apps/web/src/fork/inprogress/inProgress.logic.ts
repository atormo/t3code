import type { ActivityStatus } from "../statusbar/activity.logic";

/** A chat stays in progress this long after you last wrote in it or opened it. */
export const IN_PROGRESS_WINDOW_MS = 3 * 60 * 60 * 1000;

export interface InProgressCandidate {
  readonly key: string;
  readonly status: ActivityStatus | null;
  /** Last time you wrote in it or opened it, in ms; 0 when never. */
  readonly touchedAt: number;
  readonly createdAt: number;
}

/**
 * The chats in progress across every project: the ones working, waiting on you, failed or
 * done unseen, and the ones you touched in the last three hours. × hides a chat until you
 * touch it again, unless it is waiting on you. Newest chat first, so rows keep their place
 * when their status changes.
 */
export function selectInProgress<T extends InProgressCandidate>(
  candidates: readonly T[],
  now: number,
  dismissed: Readonly<Record<string, number>>,
): T[] {
  return candidates
    .filter((thread) => {
      if (thread.status === "attention") return true;
      const dismissedAt = dismissed[thread.key];
      if (dismissedAt !== undefined && dismissedAt >= thread.touchedAt) return false;
      return thread.status !== null || now - thread.touchedAt < IN_PROGRESS_WINDOW_MS;
    })
    .toSorted((a, b) => b.createdAt - a.createdAt);
}

/** The switcher's order: the chat you were in before this one first, the current one last. */
export function switcherOrder<T extends InProgressCandidate>(
  threads: readonly T[],
  currentKey: string | null,
): T[] {
  return threads.toSorted((a, b) => {
    if (a.key === currentKey) return 1;
    if (b.key === currentKey) return -1;
    return b.touchedAt - a.touchedAt;
  });
}

/** Case- and accent-blind match on title or project name. */
export function matchesQuery(query: string, ...fields: readonly string[]): boolean {
  const fold = (text: string) =>
    text
      .normalize("NFD")
      .replace(/\p{Diacritic}/gu, "")
      .toLowerCase();
  const words = fold(query).split(/\s+/).filter(Boolean);
  const haystack = fold(fields.join(" "));
  return words.every((word) => haystack.includes(word));
}
