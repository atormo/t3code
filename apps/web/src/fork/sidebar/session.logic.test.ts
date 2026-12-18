import { describe, expect, it } from "vite-plus/test";

import { formatSessionLength, placeInSession, splitSessionFolders } from "./session.logic";

const folder = (projectKey: string) => ({ group: { projectKey } });

describe("work session", () => {
  it("adds a project last, before another one, or moves it if it is already in", () => {
    expect(placeInSession([], "a")).toEqual(["a"]);
    expect(placeInSession(["a", "b"], "c", "b")).toEqual(["a", "c", "b"]);
    expect(placeInSession(["a", "b", "c"], "c", "a")).toEqual(["c", "a", "b"]);
    expect(placeInSession(["a", "b"], "a")).toEqual(["b", "a"]);
    expect(placeInSession(["a"], "b", "missing")).toEqual(["a", "b"]);
  });

  it("pulls session projects out of the list, from any space, in session order", () => {
    const all = [folder("a"), folder("b"), folder("c"), folder("other-space")];
    const space = [folder("a"), folder("b"), folder("c")];
    const { session, rest } = splitSessionFolders(all, space, ["other-space", "b", "gone"]);
    expect(session.map((f) => f.group.projectKey)).toEqual(["other-space", "b"]);
    expect(rest.map((f) => f.group.projectKey)).toEqual(["a", "c"]);
  });

  it("leaves the list alone when there is no session", () => {
    const space = [folder("a")];
    expect(splitSessionFolders(space, space, [])).toEqual({ session: [], rest: space });
  });

  it("says how long the session has run", () => {
    const start = "2026-12-18T10:00:00.000Z";
    expect(formatSessionLength(null, 0)).toBeNull();
    expect(formatSessionLength(start, Date.parse("2026-12-18T10:25:30.000Z"))).toBe("25m");
    expect(formatSessionLength(start, Date.parse("2026-12-18T11:05:00.000Z"))).toBe("1h 05m");
  });
});
