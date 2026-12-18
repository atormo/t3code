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
    const parentKey = derivePhysicalProjectKey(parent);
    if (parent.memberProjects.some((member) => member.physicalProjectKey === childKey)) {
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
      useSubprojectsStore.getState().unlink([childKey]);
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
      .unlink(folder.memberProjects.map((member) => member.physicalProjectKey));
  };

  return { createSubproject, makeSeparate };
}
