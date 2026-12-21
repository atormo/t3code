import { describe, expect, it } from "vite-plus/test";

import {
  IN_PROGRESS_WINDOW_MS,
  matchesQuery,
  selectInProgress,
  switcherOrder,
} from "./inProgress.logic";

const now = 10 * IN_PROGRESS_WINDOW_MS;
const thread = (
  key: string,
  status: "working" | "attention" | "unread" | "failed" | null,
  touchedAgo: number,
  createdAt = 0,
) => ({ key, status, touchedAt: now - touchedAgo, createdAt });

describe("selectInProgress", () => {
  it("keeps live chats and chats touched in the last three hours", () => {
    const keys = selectInProgress(
      [
        thread("working", "working", IN_PROGRESS_WINDOW_MS * 5),
        thread("recent", null, IN_PROGRESS_WINDOW_MS - 1),
        thread("old", null, IN_PROGRESS_WINDOW_MS + 1),
      ],
      now,
      {},
    ).map((t) => t.key);
    expect(keys).toEqual(["working", "recent"]);
  });

  it("hides a dismissed chat until you touch it again, unless it waits on you", () => {
    const dismissed = { a: now - 100, b: now - 100, c: now - 100 };
    const keys = selectInProgress(
      [thread("a", null, 200), thread("b", null, 50), thread("c", "attention", 200)],
      now,
      dismissed,
    ).map((t) => t.key);
    expect(keys).toEqual(["b", "c"]);
  });

  it("orders newest chat first", () => {
    const keys = selectInProgress(
      [thread("first", "working", 0, 1), thread("second", "unread", 0, 2)],
      now,
      {},
    ).map((t) => t.key);
    expect(keys).toEqual(["second", "first"]);
  });
});

describe("switcherOrder", () => {
  it("puts the last chat you used first and the current one last", () => {
    const keys = switcherOrder(
      [thread("current", null, 0), thread("older", null, 300), thread("previous", null, 100)],
      "current",
    ).map((t) => t.key);
    expect(keys).toEqual(["previous", "older", "current"]);
  });
});

describe("matchesQuery", () => {
  it("matches every word, ignoring case and accents", () => {
    expect(matchesQuery("logo meth", "Logo claqueta", "method")).toBe(true);
    expect(matchesQuery("clinica", "Revisión", "Clínica Ekion")).toBe(true);
    expect(matchesQuery("volta", "Hero", "liftwerk")).toBe(false);
  });
});
