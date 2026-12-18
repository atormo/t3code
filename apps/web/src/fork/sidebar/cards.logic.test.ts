import { describe, expect, it } from "vite-plus/test";

import { areaName, areaOf, cardColorHex, groupIntoAreas } from "./cards.logic";

const ROOT = "/Users/me/dev";
const projects = new Set([`${ROOT}/plastick`, `${ROOT}/admin`]);

describe("sidebar cards", () => {
  it("puts a project in the ~/dev folder that holds it", () => {
    expect(areaOf(`${ROOT}/tormo.at/liftwerk`, ROOT, projects)).toBe(`${ROOT}/tormo.at`);
    expect(areaOf(`${ROOT}/tormo.at/web/`, `${ROOT}/`, projects)).toBe(`${ROOT}/tormo.at`);
  });

  it("leaves out top-level projects, projects inside projects and anything outside ~/dev", () => {
    expect(areaOf(`${ROOT}/admin`, ROOT, projects)).toBeNull();
    expect(areaOf(`${ROOT}/plastick/clients/method`, ROOT, projects)).toBeNull();
    expect(areaOf("/Users/me/.t3/scratch/x", ROOT, projects)).toBeNull();
    expect(areaOf(`${ROOT}-old/a/b`, ROOT, projects)).toBeNull();
    expect(areaOf(`${ROOT}/a/b`, null, projects)).toBeNull();
  });

  it("gathers each area's projects where its first one was", () => {
    const area = (name: string) => (name.includes("/") ? name.split("/")[0]! : null);
    const entries = groupIntoAreas(["gymtual-x", "tormo/a", "admin", "tormo/b", "art/c"], area);
    expect(entries).toEqual([
      { kind: "folder", folder: "gymtual-x" },
      { kind: "area", area: "tormo", folders: ["tormo/a", "tormo/b"] },
      { kind: "folder", folder: "admin" },
      { kind: "area", area: "art", folders: ["art/c"] },
    ]);
  });

  it("names areas and colors", () => {
    expect(areaName(`${ROOT}/tormo.at`)).toBe("tormo.at");
    expect(cardColorHex("blue")).toBe("#60a5fa");
    expect(cardColorHex(undefined)).toBeNull();
  });
});
