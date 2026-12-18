import type { EnvironmentThreadShell } from "@t3tools/client-runtime/state/models";
import { scopedThreadKey, scopeThreadRef } from "@t3tools/client-runtime/environment";
import { ChevronDownIcon, LayersIcon, ZapIcon } from "lucide-react";
import { memo } from "react";

import {
  resolveSidebarFolderDot,
  resolveThreadLastVisitedAt,
} from "../../components/Sidebar.logic";
import { Tooltip, TooltipPopup, TooltipTrigger } from "../../components/ui/tooltip";
import { useNowMinute } from "../../hooks/useNowMinute";
import { cn } from "../../lib/utils";
import { useUiStateStore } from "../../uiStateStore";
import {
  ACTIVITY_LABEL,
  type ActivityStatus,
  summarizeActivity,
} from "../statusbar/activity.logic";
import { formatSessionLength } from "./session.logic";
import { useSidebarSessionStore } from "./sessionStore";
import type { SidebarRowDragProps } from "./useSidebarProjectDrag";

const DOT_CLASS: Record<ActivityStatus, string> = {
  attention: "bg-warning",
  failed: "bg-error",
  unread: "bg-success",
  working: "bg-info",
};
const STATUS_ORDER = ["attention", "failed", "unread", "working"] as const;

/** One dot and count per status the threads are in: working, waiting on you, done, failed. */
function StatusCounts({ threads }: { threads: readonly EnvironmentThreadShell[] }) {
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
 * The work session's header at the top of the boring sidebar: how long it has run, what its
 * threads are doing, and a button that ends it. Empty, it is the place to drop projects.
 */
export const SidebarSessionHeader = memo(function SidebarSessionHeader(props: {
  projectCount: number;
  threads: readonly EnvironmentThreadShell[];
  /** A project from outside the session is being dragged. */
  dragging: boolean;
  dropProps: SidebarRowDragProps;
}) {
  const { projectCount, threads, dragging, dropProps } = props;
  const startedAt = useSidebarSessionStore((state) => state.startedAt);
  const collapsed = useSidebarSessionStore((state) => state.collapsed);
  const setCollapsed = useSidebarSessionStore((state) => state.setCollapsed);
  const end = useSidebarSessionStore((state) => state.end);
  const now = useNowMinute();

  if (projectCount === 0) {
    return (
      <li
        {...dropProps}
        draggable={false}
        data-fork-session-zone=""
        data-dragging={dragging ? "" : undefined}
        className="relative mb-2 list-none rounded-(--control-radius) border border-dashed border-sidebar-border px-(--sidebar-row-content-inset) py-1.5 text-xs text-sidebar-muted-foreground/70 transition-colors data-dragging:border-primary/60 data-dragging:text-sidebar-foreground"
      >
        <span className="flex items-center gap-2">
          <ZapIcon aria-hidden className="size-3.5 shrink-0" />
          {dragging ? "Drop to work on it now" : "Drag projects here to start a session"}
        </span>
      </li>
    );
  }

  // The tick is UTC, truncated to the minute.
  const length = formatSessionLength(startedAt, Date.parse(`${now}:00Z`));

  return (
    <li
      {...dropProps}
      draggable={false}
      data-testid="sidebar-session"
      data-fork-session-header=""
      className="group/session relative list-none"
    >
      <div className="flex h-7 items-center gap-1 rounded-(--control-radius) hover:bg-sidebar-row-hover">
        <button
          type="button"
          role="treeitem"
          tabIndex={-1}
          data-sidebar-row="fork-session"
          aria-expanded={!collapsed}
          onClick={() => setCollapsed(!collapsed)}
          className="flex h-7 min-w-0 flex-1 cursor-pointer items-center gap-2 rounded-(--control-radius) px-(--sidebar-row-content-inset) text-left outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring"
        >
          <ZapIcon aria-hidden className="size-3.5 shrink-0 fill-primary/20 text-primary" />
          <span className="shrink-0 text-xs font-semibold tracking-wide text-sidebar-foreground uppercase">
            Session
          </span>
          {length !== null && (
            <span className="shrink-0 text-xs tabular-nums text-sidebar-muted-foreground">
              {length}
            </span>
          )}
          <span className="flex min-w-0 flex-1 items-center justify-end gap-2">
            <StatusCounts threads={threads} />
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
              <button
                type="button"
                onClick={end}
                className="mr-1 h-5 shrink-0 cursor-pointer rounded-sm px-1.5 text-xs text-sidebar-muted-foreground opacity-0 outline-none hover:bg-accent hover:text-sidebar-foreground focus-visible:opacity-100 focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring group-hover/session:opacity-100"
              />
            }
          >
            End
          </TooltipTrigger>
          <TooltipPopup>Put every project back in its folder</TooltipPopup>
        </Tooltip>
      </div>
    </li>
  );
});

/**
 * Heads the project list below the session. Closed, it hides every folder and project and
 * still shows what their threads are doing.
 */
export const SidebarProjectsHeader = memo(function SidebarProjectsHeader(props: {
  projectCount: number;
  threads: readonly EnvironmentThreadShell[];
  /** Draws a line above it, closing the session block. */
  afterSession: boolean;
}) {
  const collapsed = useSidebarSessionStore((state) => state.projectsCollapsed);
  const setCollapsed = useSidebarSessionStore((state) => state.setProjectsCollapsed);
  return (
    <li
      data-testid="sidebar-projects-header"
      className={cn(
        "relative mb-1 list-none",
        props.afterSession && "mt-3 border-t border-sidebar-border pt-2",
      )}
    >
      <button
        type="button"
        role="treeitem"
        tabIndex={-1}
        data-sidebar-row="fork-projects"
        aria-expanded={!collapsed}
        onClick={() => setCollapsed(!collapsed)}
        className="flex h-7 w-full cursor-pointer items-center gap-2 rounded-(--control-radius) px-(--sidebar-row-content-inset) text-left outline-none hover:bg-sidebar-row-hover focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring"
      >
        <LayersIcon aria-hidden className="size-3.5 shrink-0 text-sidebar-muted-foreground" />
        <span className="shrink-0 text-xs font-semibold tracking-wide text-sidebar-muted-foreground uppercase">
          Projects
        </span>
        <span className="shrink-0 text-xs tabular-nums text-sidebar-muted-foreground">
          {props.projectCount}
        </span>
        <span className="flex min-w-0 flex-1 items-center justify-end gap-2">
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
    </li>
  );
});
