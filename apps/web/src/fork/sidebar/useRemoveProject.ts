import { scopeProjectRef, scopeThreadRef } from "@t3tools/client-runtime/environment";
import { planProjectRemoval } from "@t3tools/client-runtime/state/projects";
import { mapAtomCommandResult, settlePromise } from "@t3tools/client-runtime/state/runtime";
import { shellSnapshotSequence } from "@t3tools/client-runtime/state/shell";
import { useMessages } from "gt-react";

import { useComposerDraftStore } from "../../composerDraftStore";
import { checkProjectAccess, reportProjectFailure } from "../../hooks/useProjectGroupUpdate";
import { useStableCallback } from "../../hooks/useStableCallback";
import { releaseProjectDraftUploads } from "../../lib/composerDraftUploads";
import { readLocalApi } from "../../localApi";
import { appAtomRegistry } from "../../rpc/atomRegistry";
import type { SidebarProjectSnapshot } from "../../sidebarProjectGrouping";
import { readThreadShells, waitForProjectRemoval } from "../../state/entities";
import { readUnloadedThreadCount } from "../../state/olderSettledShelf";
import { projectEnvironment } from "../../state/projects";
import { environmentShell } from "../../state/shell";
import { useOrchestrationCommand } from "../../state/use-orchestration-command";

/**
 * Fork: removes a whole project from the sidebar's right-click menu, the same way
 * Project settings → Remove does. Its threads go with it; the folder on disk stays.
 */
export function useRemoveProject() {
  const resolveMessage = useMessages();
  const deleteProject = useOrchestrationCommand(projectEnvironment.delete, {
    reportFailure: false,
  });

  return useStableCallback(async (group: SidebarProjectSnapshot) => {
    const members = group.memberProjects;
    const failureTitle = "Failed to remove project";
    if (checkProjectAccess(members, failureTitle, resolveMessage)) return;
    const api = readLocalApi();
    if (!api) return;

    const threads = readThreadShells();
    const { projectThreads, confirmationMessage, confirmedThreads } = planProjectRemoval(
      {
        members,
        groupMemberCount: members.length,
        hasOtherMembers: false,
        displayName: group.displayName,
        threads,
        unloadedThreadCount: readUnloadedThreadCount(members, threads),
        snapshotSequence: (environmentId) =>
          shellSnapshotSequence(
            appAtomRegistry.get(environmentShell.stateValueAtom(environmentId)),
          ),
      },
      resolveMessage,
    );
    const confirmed = await settlePromise(() =>
      api.dialogs.confirm(`${confirmationMessage}\n\nThe folder stays on disk.`, {
        variant: "destructive",
      }),
    );
    if (confirmed._tag === "Failure" || !confirmed.value) return;

    const draftStore = useComposerDraftStore.getState();
    for (const member of members) {
      if (checkProjectAccess([member], failureTitle, resolveMessage)) return;
      const memberThreads = projectThreads.filter(
        (thread) => thread.environmentId === member.environmentId && thread.projectId === member.id,
      );
      const result = mapAtomCommandResult(
        await deleteProject({
          environmentId: member.environmentId,
          input: { projectId: member.id, force: true, ...confirmedThreads(member) },
        }),
        () => undefined,
      );
      if (result._tag === "Failure") {
        reportProjectFailure(`Failed to remove "${member.title}"`, result, resolveMessage);
        return;
      }
      const projectRef = scopeProjectRef(member.environmentId, member.id);
      await waitForProjectRemoval(projectRef);
      releaseProjectDraftUploads(
        projectRef,
        memberThreads.map((thread) => scopeThreadRef(thread.environmentId, thread.id)),
      );
      draftStore.clearProjectDraftThreadId(projectRef);
    }
  });
}
