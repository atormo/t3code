import { scopedThreadKey } from "@t3tools/client-runtime/environment";
import { ChevronDownIcon, ClockIcon, XIcon } from "lucide-react";
import type { ReactNode } from "react";

import { ProjectFavicon } from "../../components/ProjectFavicon";
import { useThreadRouteTarget } from "../../hooks/useThreadRouteTarget";
import { cn } from "../../lib/utils";
import { ACTIVITY_LABEL } from "../statusbar/activity.logic";
import { InProgressDot } from "./InProgressDot";
import { useInProgressStore } from "./inProgressStore";
import { useInProgressThreads, useOpenThread } from "./useInProgressThreads";

/**
 * Above the project list: the chats in progress across every project, so the ones you are
 * working in sit together. They stay in their project too; this is a shortcut to them.
 */
export function SidebarInProgress(): ReactNode {
  const threads = useInProgressThreads();
  const collapsed = useInProgressStore((store) => store.collapsed);
  const setCollapsed = useInProgressStore((store) => store.setCollapsed);
  const dismiss = useInProgressStore((store) => store.dismiss);
  const openThread = useOpenThread();
  const routeTarget = useThreadRouteTarget();
  const currentKey = routeTarget?.kind === "server" ? scopedThreadKey(routeTarget.threadRef) : null;
  if (threads.length === 0) return null;

  return (
    <li data-testid="sidebar-in-progress" className="mb-2 list-none">
      <button
        type="button"
        data-sidebar-row="fork-in-progress"
        aria-expanded={!collapsed}
        onClick={() => setCollapsed(!collapsed)}
        className="flex h-7 w-full cursor-pointer items-center gap-2 rounded-(--control-radius) px-(--sidebar-row-content-inset) text-left outline-none hover:bg-sidebar-row-hover focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring"
      >
        <ClockIcon aria-hidden className="size-3.5 shrink-0 text-sidebar-muted-foreground" />
        <span className="truncate text-xs font-semibold tracking-wide text-sidebar-muted-foreground uppercase">
          In progress
        </span>
        <span className="shrink-0 text-xs tabular-nums text-sidebar-muted-foreground">
          {threads.length}
        </span>
        <span className="flex-1" />
        <ChevronDownIcon
          aria-hidden
          className={cn(
            "size-3 shrink-0 text-sidebar-muted-foreground transition-transform",
            collapsed && "-rotate-90",
          )}
        />
      </button>
      {!collapsed && (
        <ul className="flex flex-col">
          {threads.map((thread) => (
            <li key={thread.key} className="group/in-progress relative list-none">
              <button
                type="button"
                data-sidebar-row={`fork-in-progress:${thread.key}`}
                aria-current={thread.key === currentKey ? "page" : undefined}
                onClick={() => openThread(thread.ref)}
                className={cn(
                  "flex h-7 w-full cursor-pointer items-center gap-2 rounded-(--control-radius) pr-7 pl-(--sidebar-row-content-inset) text-left text-sm outline-none hover:bg-sidebar-row-hover focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring",
                  thread.key === currentKey && "bg-sidebar-row-hover",
                )}
              >
                <InProgressDot status={thread.status} />
                {thread.project && (
                  <ProjectFavicon project={thread.project} className="size-3.5 shrink-0" defer />
                )}
                <span className="min-w-0 flex-1 truncate text-sidebar-foreground">
                  {thread.title}
                </span>
                {thread.project && (
                  <span className="max-w-[40%] shrink-0 truncate text-xs text-sidebar-muted-foreground">
                    {thread.project.title}
                  </span>
                )}
                <span className="sr-only">
                  {thread.status ? ACTIVITY_LABEL[thread.status] : "Recent"}
                </span>
              </button>
              <button
                type="button"
                aria-label={`Remove ${thread.title} from In progress`}
                onClick={() => dismiss(thread.key)}
                className="absolute top-1/2 right-1 flex size-5 -translate-y-1/2 cursor-pointer items-center justify-center rounded-sm text-sidebar-muted-foreground opacity-0 outline-none group-hover/in-progress:opacity-100 hover:bg-accent hover:text-sidebar-foreground focus-visible:opacity-100 focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring"
              >
                <XIcon aria-hidden className="size-3" />
              </button>
            </li>
          ))}
        </ul>
      )}
    </li>
  );
}
