import { describe, expect, it } from "vite-plus/test";

import { resolveSubprojectParents, subprojectsOf, withoutSubprojects } from "./subprojects.logic";

const folder = (projectKey: string, ...physical: string[]) => ({
  group: {
    projectKey,
    memberProjects: (physical.length > 0 ? physical : [projectKey]).map((physicalProjectKey) => ({
      physicalProjectKey,
    })),
  },
});

describe("subprojects", () => {
  const folders = [
    folder("repo:plastick", "env:/dev/plastick"),
    folder("env:/dev/plastick/clients/method"),
    folder("env:/dev/plastick/clients/volta"),
    folder("env:/dev/gymtual"),
  ];
  const links = {
    "env:/dev/plastick/clients/method": "env:/dev/plastick",
    "env:/dev/plastick/clients/volta": "env:/dev/plastick",
    "env:/gone": "env:/dev/plastick",
  };

  it("finds each subproject's folder through its physical keys", () => {
    const parents = resolveSubprojectParents(folders, links);
    expect([...parents]).toEqual([
      ["env:/dev/plastick/clients/method", "repo:plastick"],
      ["env:/dev/plastick/clients/volta", "repo:plastick"],
    ]);
  });

  it("keeps one level and ignores a link to itself", () => {
    const parents = resolveSubprojectParents(folders, {
      "env:/dev/plastick/clients/method": "env:/dev/plastick",
      "env:/dev/plastick/clients/volta": "env:/dev/plastick/clients/method",
      "env:/dev/gymtual": "env:/dev/gymtual",
    });
    expect([...parents.keys()]).toEqual(["env:/dev/plastick/clients/method"]);
  });

  it("draws subprojects under their parent, except one in the session", () => {
    const parents = resolveSubprojectParents(folders, links);
    expect(withoutSubprojects(folders, parents).map((f) => f.group.projectKey)).toEqual([
      "repo:plastick",
      "env:/dev/gymtual",
    ]);
    expect(
      subprojectsOf("repo:plastick", folders, parents, ["env:/dev/plastick/clients/volta"]).map(
        (f) => f.group.projectKey,
      ),
    ).toEqual(["env:/dev/plastick/clients/method"]);
  });
});
