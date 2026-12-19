import { describe, expect, it } from "vite-plus/test";

import { tabOf } from "./tabs.logic";

const dev = "/Users/me/dev";
const folder = (projectKey: string, workspaceRoot: string) => ({ projectKey, workspaceRoot });

describe("tabOf", () => {
  it("puts ~/dev/admin and what is inside it in Admin", () => {
    expect(tabOf(folder("a", `${dev}/admin`), {}, dev)).toBe("admin");
    expect(tabOf(folder("b", `${dev}/admin/keys/`), {}, dev)).toBe("admin");
  });

  it("keeps everything else in Projects", () => {
    expect(tabOf(folder("c", `${dev}/administrator`), {}, dev)).toBe("projects");
    expect(tabOf(folder("d", `${dev}/plastick`), {}, dev)).toBe("projects");
    expect(tabOf(folder("e", `${dev}/admin`), {}, null)).toBe("projects");
  });

  it("lets a tab picked by hand win", () => {
    expect(tabOf(folder("a", `${dev}/admin`), { a: "projects" }, dev)).toBe("projects");
    expect(tabOf(folder("d", `${dev}/plastick`), { d: "admin" }, dev)).toBe("admin");
  });
});
