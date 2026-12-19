import { describe, expect, it } from "vite-plus/test";

import {
  detachParkedSubprojects,
  resolveSubprojectParents,
  subprojectsOf,
  withoutSubprojects,
} from "./subprojects.logic";

const folder = (
  projectKey: string,
  workspaceRoot: string,
  extra: { isScratch?: boolean } = {},
) => ({
  group: {
    projectKey,
    environmentId: "env",
    workspaceRoot,
    ...extra,
    memberProjects: [{ physicalProjectKey: `env:${workspaceRoot}` }],
  },
});

const plastick = folder("plastick", "/dev/plastick");
const method = folder("method", "/dev/plastick/clients/method");
const volta = folder("volta", "/dev/plastick/clients/volta/");
const deep = folder("deep", "/dev/plastick/clients/volta/app");
const lookalike = folder("plastick-database", "/dev/plastick-database");
const gymtual = folder("gymtual", "/dev/gymtual");
const all = [gymtual, deep, volta, method, lookalike, plastick];

describe("subprojects", () => {
  it("hangs a project from the project whose folder holds it", () => {
    const parents = resolveSubprojectParents(all, {});
    expect(parents.get("method")).toBe("plastick");
    expect(parents.get("volta")).toBe("plastick");
    expect(parents.has("plastick-database")).toBe(false);
    expect(parents.has("gymtual")).toBe(false);
  });

  it("keeps one level: a deeper folder hangs from the top-level project", () => {
    expect(resolveSubprojectParents(all, {}).get("deep")).toBe("plastick");
  });

  it("follows a hand link, and keeps apart what the user separated", () => {
    const parents = resolveSubprojectParents(all, { "env:/dev/gymtual": "env:/dev/plastick" }, [
      "env:/dev/plastick/clients/method",
    ]);
    expect(parents.get("gymtual")).toBe("plastick");
    expect(parents.has("method")).toBe(false);
  });

  it("never nests scratch projects", () => {
    const scratch = folder("scratch", "/dev/plastick/tmp", { isScratch: true });
    expect(resolveSubprojectParents([plastick, scratch], {}).size).toBe(0);
  });

  it("lists a parent's subprojects and leaves them out of the top level", () => {
    const parents = resolveSubprojectParents(all, {});
    expect(subprojectsOf("plastick", all, parents).map((f) => f.group.projectKey)).toEqual([
      "deep",
      "volta",
      "method",
    ]);
    expect(withoutSubprojects(all, parents).map((f) => f.group.projectKey)).toEqual([
      "gymtual",
      "plastick-database",
      "plastick",
    ]);
  });
});

describe("detachParkedSubprojects", () => {
  it("takes only parked subprojects out of their parent", () => {
    const parents = new Map([
      ["muhju", "plastick"],
      ["volta", "plastick"],
    ]);
    const kept = detachParkedSubprojects(parents, (key) => key === "muhju");
    expect([...kept.keys()]).toEqual(["volta"]);
  });
});
