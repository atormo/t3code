/**
 * Opening a chat from In progress or ⌘E keeps the sidebar where it is: the list stays at the
 * top instead of scrolling down to the chat's row in its project. Any other way of opening
 * a chat still scrolls to it.
 */
let quietKey: string | null = null;

export function openQuietly(threadKey: string): void {
  quietKey = threadKey;
}

/** Whether the route's chat was opened quietly. A different route clears the mark. */
export function isQuietRoute(routeKey: string | null): boolean {
  if (routeKey !== null && routeKey !== quietKey) quietKey = null;
  return routeKey !== null && routeKey === quietKey;
}
