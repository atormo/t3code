import { cn } from "../../lib/utils";
import type { ActivityStatus } from "../statusbar/activity.logic";

const DOT_CLASS: Record<ActivityStatus, string> = {
  attention: "bg-warning",
  failed: "bg-error",
  unread: "bg-success",
  working: "bg-info",
};

/** Filled for a live status; a hollow ring for a chat you only touched recently. */
export function InProgressDot({ status }: { status: ActivityStatus | null }) {
  return (
    <span
      aria-hidden
      className={cn(
        "size-1.5 shrink-0 rounded-full",
        status === null ? "ring-1 ring-sidebar-muted-foreground/60 ring-inset" : DOT_CLASS[status],
      )}
    />
  );
}
