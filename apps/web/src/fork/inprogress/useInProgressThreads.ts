import { scopedThreadKey, scopeThreadRef } from "@t3tools/client-runtime/environment";
import type { EnvironmentProject } from "@t3tools/client-runtime/state/models";
import { isListedThreadLineage, type ScopedThreadRef } from "@t3tools/contracts";
import { useNavigate } from "@tanstack/react-router";

import {
  resolveSidebarFolderDot,
  resolveThreadLastVisitedAt,
} from "../../components/Sidebar.logic";
import { useNowMinute } from "../../hooks/useNowMinute";
import { useStableCallback } from "../../hooks/useStableCallback";
import { useProjects, useVisibleThreadShells } from "../../state/entities";
import { buildThreadRouteParams } from "../../threadRoutes";
import { useUiStateStore } from "../../uiStateStore";
import type { ActivityStatus } from "../statusbar/activity.logic";
import { selectInProgress } from "./inProgress.logic";
import { useInProgressStore } from "./inProgressStore";
import { openQuietly } from "./quietNavigation";

export interface InProgressThread {
  readonly key: string;
  readonly ref: ScopedThreadRef;
  readonly title: string;
  readonly status: ActivityStatus | null;
  readonly touchedAt: number;
  readonly createdAt: number;
  readonly project: EnvironmentProject | null;
}

const toMs = (iso: string | null | undefined) => {
  const ms = iso ? Date.parse(iso) : Number.NaN;
  return Number.isNaN(ms) ? 0 : ms;
};

/** The chats in progress across every project (see inProgress.logic). */
export function useInProgressThreads(): readonly InProgressThread[] {
  const shells = useVisibleThreadShells();
  const projects = useProjects();
  const localVisited = useUiStateStore((store) => store.threadLastVisitedAtById);
  const dismissed = useInProgressStore((store) => store.dismissed);
  const now = toMs(`${useNowMinute()}:00Z`);

  const projectByKey = new Map(
    projects.map((project) => [`${project.environmentId}:${project.id}`, project] as const),
  );
  const candidates = shells.flatMap((thread): InProgressThread[] => {
    if (thread.archivedAt !== null || !isListedThreadLineage(thread.lineage)) return [];
    const ref = scopeThreadRef(thread.environmentId, thread.id);
    const key = scopedThreadKey(ref);
    const lastVisitedAt = resolveThreadLastVisitedAt(thread.lastVisitedAt, localVisited[key]);
    return [
      {
        key,
        ref,
        title: thread.title,
        status: resolveSidebarFolderDot([{ ...thread, lastVisitedAt }]),
        touchedAt: Math.max(
          toMs(thread.latestUserAuthoredMessageAt ?? thread.latestUserMessageAt),
          toMs(lastVisitedAt),
        ),
        createdAt: toMs(thread.createdAt),
        project: projectByKey.get(`${thread.environmentId}:${thread.projectId}`) ?? null,
      },
    ];
  });
  return selectInProgress(candidates, now, dismissed);
}

export function useOpenThread() {
  const navigate = useNavigate();
  return useStableCallback((ref: ScopedThreadRef) => {
    openQuietly(scopedThreadKey(ref));
    void navigate({ to: "/$environmentId/$threadId", params: buildThreadRouteParams(ref) });
  });
}
