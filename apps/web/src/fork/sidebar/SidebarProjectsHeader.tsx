import type { EnvironmentThreadShell } from "@t3tools/client-runtime/state/models";
import { scopedThreadKey, scopeThreadRef } from "@t3tools/client-runtime/environment";
import { ChevronDownIcon, LayersIcon, PlusIcon, WrenchIcon } from "lucide-react";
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
import { SIDEBAR_TAB_LABEL, SIDEBAR_TABS, type SidebarTab } from "./tabs.logic";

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
 * Heads the project list: the Projects and Admin tabs, an add-project button and a fold.
 * Closed, it hides every folder and project and still shows what their threads are doing.
 * A tab that is not on show still shows its threads' dots, so work there is not missed.
 */
export const SidebarProjectsHeader = memo(function SidebarProjectsHeader(props: {
  projectCount: Record<SidebarTab, number>;
  threads: Record<SidebarTab, readonly EnvironmentThreadShell[]>;
  onAddProject: () => void;
}) {
  const collapsed = useProjectListStore((state) => state.collapsed);
  const setCollapsed = useProjectListStore((state) => state.setCollapsed);
  const tab = useProjectListStore((state) => state.tab);
  const setTab = useProjectListStore((state) => state.setTab);
  return (
    <li data-testid="sidebar-projects-header" className="relative mb-1 list-none">
      <div className="flex h-7 items-center gap-1 px-(--sidebar-row-content-inset)">
        <div
          role="tablist"
          aria-label="Project tabs"
          className="flex min-w-0 flex-1 items-center gap-1"
        >
          {SIDEBAR_TABS.map((candidate) => {
            const selected = candidate === tab;
            return (
              <button
                key={candidate}
                type="button"
                role="tab"
                aria-selected={selected}
                data-sidebar-row={`fork-tab:${candidate}`}
                onClick={() => (selected ? setCollapsed(!collapsed) : setTab(candidate))}
                className={cn(
                  "flex h-6 shrink-0 cursor-pointer items-center gap-1.5 rounded-(--control-radius) px-1.5 text-xs font-semibold tracking-wide uppercase outline-none hover:bg-sidebar-row-hover focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring",
                  selected ? "text-sidebar-foreground" : "text-sidebar-muted-foreground",
                )}
              >
                {candidate === "projects" ? (
                  <LayersIcon aria-hidden className="size-3.5 shrink-0" />
                ) : (
                  <WrenchIcon aria-hidden className="size-3.5 shrink-0" />
                )}
                {SIDEBAR_TAB_LABEL[candidate]}
                <span className="font-normal tabular-nums text-sidebar-muted-foreground">
                  {props.projectCount[candidate]}
                </span>
                {(!selected || collapsed) && <StatusCounts threads={props.threads[candidate]} />}
              </button>
            );
          })}
        </div>
        <Tooltip>
          <TooltipTrigger
            render={
              <Button
                size="icon-xs"
                variant="ghost-muted"
                aria-label="Add project"
                onClick={props.onAddProject}
              />
            }
          >
            <PlusIcon aria-hidden />
          </TooltipTrigger>
          <TooltipPopup>Add project</TooltipPopup>
        </Tooltip>
        <Button
          size="icon-xs"
          variant="ghost-muted"
          aria-label={collapsed ? "Show projects" : "Hide projects"}
          aria-expanded={!collapsed}
          onClick={() => setCollapsed(!collapsed)}
        >
          <ChevronDownIcon
            aria-hidden
            className={cn("transition-transform", collapsed && "-rotate-90")}
          />
        </Button>
      </div>
    </li>
  );
});
