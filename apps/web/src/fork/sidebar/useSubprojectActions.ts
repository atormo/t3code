import { thrownErrorMessage } from "@t3tools/client-runtime/errors";
import { derivePhysicalProjectKey } from "@t3tools/client-runtime/state/project-grouping";
import { inferProjectTitleFromPath } from "@t3tools/client-runtime/state/projects";
import {
  isAtomCommandInterrupted,
  squashAtomCommandFailure,
} from "@t3tools/client-runtime/state/runtime";
import { useMessages } from "gt-react";

import { stackedThreadToast, toastManager } from "../../components/ui/toast";
import { persistClientSettingsUpdate } from "../../hooks/useSettings";
import { newProjectId } from "../../lib/utils";
import { readLocalApi } from "../../localApi";
import { withProjectGroupingOverride } from "../../sidebarProjectGrouping";
import type { SidebarProjectSnapshot } from "../../sidebarProjectGrouping";
import { useProjects } from "../../state/entities";
import { projectEnvironment } from "../../state/projects";
import { useAtomCommand } from "../../state/use-atom-command";
import { useSubprojectsStore } from "./subprojectsStore";

/** Keeps a project out of its repository's folder, so it can show on its own. */
function keepSeparate(physicalKey: string) {
  return persistClientSettingsUpdate((current) => ({
    ...current,
    sidebarProjectGroupingOverrides: withProjectGroupingOverride(
      current.sidebarProjectGroupingOverrides,
      physicalKey,
      "separate",
    ),
  }));
}

/** The parent's own checkout: the member with the shortest path, not a subfolder of it. */
function parentPhysicalKey(parent: SidebarProjectSnapshot): string {
  const top = parent.memberProjects
    .filter((member) => member.environmentId === parent.environmentId)
    .toSorted((a, b) => a.workspaceRoot.length - b.workspaceRoot.length)[0];
  return top?.physicalProjectKey ?? derivePhysicalProjectKey(parent);
}

function showError(title: string, description: string) {
  toastManager.add(stackedThreadToast({ type: "error", title, description }));
}

/** "New subproject…" and "Make separate project" for the sidebar's project menu. */
export function useSubprojectActions() {
  const messages = useMessages();
  const projects = useProjects();
  const createProject = useAtomCommand(projectEnvironment.create, { reportFailure: false });

  /** Asks for a folder, usually inside the parent, and shows it as the parent's subproject. */
  const createSubproject = async (parent: SidebarProjectSnapshot) => {
    const api = readLocalApi();
    if (!api) return;
    const path = await api.dialogs
      .pickFolder({ initialPath: parent.workspaceRoot })
      .catch(() => null);
    if (!path) return;
    const child = { environmentId: parent.environmentId, workspaceRoot: path };
    const childKey = derivePhysicalProjectKey(child);
    // The folder can group several checkouts of one repository, the subfolder among them;
    // the parent is the one at the top.
    const parentKey = parentPhysicalKey(parent);
    if (childKey === parentKey) {
      showError("Pick another folder", `That folder is ${parent.displayName} itself.`);
      return;
    }
    try {
      await keepSeparate(childKey);
    } catch (error) {
      showError("Could not add the subproject", thrownErrorMessage(error, messages) ?? "");
      return;
    }
    useSubprojectsStore.getState().link(childKey, parentKey);
    if (projects.some((project) => derivePhysicalProjectKey(project) === childKey)) return;
    const created = await createProject({
      environmentId: parent.environmentId,
      input: {
        projectId: newProjectId(),
        title: inferProjectTitleFromPath(path),
        workspaceRoot: path,
        createWorkspaceRootIfMissing: false,
        defaultModelSelection: null,
      },
    });
    if (created._tag === "Failure") {
      useSubprojectsStore.getState().keepApart([childKey]);
      if (isAtomCommandInterrupted(created)) return;
      showError(
        "Could not add the subproject",
        thrownErrorMessage(squashAtomCommandFailure(created), messages) ?? "",
      );
    }
  };

  /** Shows a subproject as a project of its own again. Its threads stay where they are. */
  const makeSeparate = (folder: SidebarProjectSnapshot) => {
    useSubprojectsStore
      .getState()
      .keepApart(folder.memberProjects.map((member) => member.physicalProjectKey));
  };

  return { createSubproject, makeSeparate };
}
