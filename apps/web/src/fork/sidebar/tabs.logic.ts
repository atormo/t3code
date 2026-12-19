/** Fork: the sidebar's two project tabs. */
export type SidebarTab = "projects" | "admin";

export const SIDEBAR_TABS: readonly SidebarTab[] = ["projects", "admin"];

export const SIDEBAR_TAB_LABEL: Record<SidebarTab, string> = {
  projects: "Projects",
  admin: "Admin",
};

/**
 * Which tab a project sits in. A tab picked by hand wins; otherwise `~/dev/admin`
 * and anything inside it goes to Admin, the rest to Projects.
 */
export function tabOf(
  folder: { readonly projectKey: string; readonly workspaceRoot: string },
  placement: Readonly<Record<string, SidebarTab>>,
  projectsRoot: string | null,
): SidebarTab {
  const picked = placement[folder.projectKey];
  if (picked !== undefined) return picked;
  if (projectsRoot === null) return "projects";
  const admin = `${projectsRoot.replace(/[\\/]+$/, "")}/admin`;
  const root = folder.workspaceRoot.replace(/[\\/]+$/, "");
  return root === admin || root.startsWith(`${admin}/`) ? "admin" : "projects";
}
