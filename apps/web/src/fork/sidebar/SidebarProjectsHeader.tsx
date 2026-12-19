import type { EnvironmentThreadShell } from "@t3tools/client-runtime/state/models";
import { scopedThreadKey, scopeThreadRef } from "@t3tools/client-runtime/environment";
import { ChevronDownIcon, LayersIcon, PlusIcon } from "lucide-react";
import { memo } from "react";

import {
  resolveSidebarFolderDot,
  resolveThreadLastVisitedAt,
} from "../../components/Sidebar.logic";
import { Button } from "../../components/ui/button";
import { Tooltip, TooltipPopup, TooltipTrigger } from "../../components/ui/tooltip";
import { cn } from "../../lib/utils";
import { useUiStateStore } from "../../uiStateStore";
import {
  ACTIVITY_LABEL,
  type ActivityStatus,
  summarizeActivity,
} from "../statusbar/activity.logic";
import { useProjectListStore } from "./projectListStore";

const DOT_CLASS: Record<ActivityStatus, string> = {
  attention: "bg-warning",
  failed: "bg-error",
  unread: "bg-success",
  working: "bg-info",
};
const STATUS_ORDER = ["attention", "failed", "unread", "working"] as const;

/** One dot and count per status the threads are in: working, waiting on you, done, failed. */
export function StatusCounts({ threads }: { threads: readonly EnvironmentThreadShell[] }) {
  const visited = useUiStateStore((state) => state.threadLastVisitedAtById);
  const statuses = threads.flatMap((thread) => {
    const status = resolveSidebarFolderDot([
      {
        ...thread,
        lastVisitedAt: resolveThreadLastVisitedAt(
          thread.lastVisitedAt,
          visited[scopedThreadKey(scopeThreadRef(thread.environmentId, thread.id))],
        ),
      },
    ]);
    return status === null ? [] : [{ key: thread.id, status }];
  });
  const { counts } = summarizeActivity(statuses);
  return STATUS_ORDER.filter((status) => counts[status] > 0).map((status) => (
    <span
      key={status}
      className="flex items-center gap-1 text-xs tabular-nums text-sidebar-muted-foreground"
    >
      <span aria-hidden className={cn("size-1.5 rounded-full", DOT_CLASS[status])} />
      {counts[status]}
      <span className="sr-only">{ACTIVITY_LABEL[status]}</span>
    </span>
  ));
}

/**
 * Heads the project list, with a button to add a project. Closed, it hides every
 * folder and project and still shows what their threads are doing.
 */
export const SidebarProjectsHeader = memo(function SidebarProjectsHeader(props: {
  projectCount: number;
  threads: readonly EnvironmentThreadShell[];
  onAddProject: () => void;
}) {
  const collapsed = useProjectListStore((state) => state.collapsed);
  const setCollapsed = useProjectListStore((state) => state.setCollapsed);
  return (
    <li
      data-testid="sidebar-projects-header"
      className="relative mb-1 flex list-none items-center gap-1"
    >
      <button
        type="button"
        role="treeitem"
        tabIndex={-1}
        data-sidebar-row="fork-projects"
        aria-expanded={!collapsed}
        onClick={() => setCollapsed(!collapsed)}
        className="flex h-7 min-w-0 flex-1 cursor-pointer items-center gap-2 rounded-(--control-radius) px-(--sidebar-row-content-inset) text-left outline-none hover:bg-sidebar-row-hover focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring"
      >
        <LayersIcon aria-hidden className="size-3.5 shrink-0 text-sidebar-muted-foreground" />
        <span className="truncate text-xs font-semibold tracking-wide text-sidebar-muted-foreground uppercase">
          Projects
        </span>
        <span className="shrink-0 text-xs tabular-nums text-sidebar-muted-foreground">
          {props.projectCount}
        </span>
        <span className="flex min-w-0 flex-1 items-center justify-end gap-2 overflow-hidden">
          {collapsed && <StatusCounts threads={props.threads} />}
        </span>
        <ChevronDownIcon
          aria-hidden
          className={cn(
            "size-3 shrink-0 text-sidebar-muted-foreground transition-transform",
            collapsed && "-rotate-90",
          )}
        />
      </button>
      <Tooltip>
        <TooltipTrigger
          render={
            <Button
              size="icon-xs"
              variant="ghost-muted"
              className="shrink-0"
              aria-label="Add project"
              onClick={props.onAddProject}
            />
          }
        >
          <PlusIcon aria-hidden />
        </TooltipTrigger>
        <TooltipPopup>Add project</TooltipPopup>
      </Tooltip>
    </li>
  );
});
