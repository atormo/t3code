import { scopedThreadKey } from "@t3tools/client-runtime/environment";
import { SearchIcon } from "lucide-react";
import { useEffect, useEffectEvent, useRef, useState, type KeyboardEvent } from "react";

import { ProjectFavicon } from "../../components/ProjectFavicon";
import { CommandDialog, CommandDialogPopup } from "../../components/ui/command";
import { Kbd } from "../../components/ui/kbd";
import { useThreadRouteTarget } from "../../hooks/useThreadRouteTarget";
import { cn, isMacPlatform } from "../../lib/utils";
import { ACTIVITY_LABEL } from "../statusbar/activity.logic";
import { matchesQuery, switcherOrder } from "./inProgress.logic";
import { InProgressDot } from "./InProgressDot";
import { useInProgressThreads, useOpenThread } from "./useInProgressThreads";

const isMac = typeof navigator !== "undefined" && isMacPlatform(navigator.platform);
const isSwitcherKey = (event: globalThis.KeyboardEvent) =>
  event.code === "KeyE" &&
  (isMac ? event.metaKey && !event.ctrlKey : event.ctrlKey && !event.metaKey) &&
  !event.shiftKey &&
  !event.altKey;

/**
 * ⌘E: a Raycast-style switcher over the chats in progress. The chat you are in heads the list
 * and the highlight starts on the next one, so ⌘E then Enter changes chat. Type to filter; ⌘E
 * again moves down, and letting go of ⌘ after that opens the highlighted chat. A click or tap
 * outside closes it.
 */
export function InProgressSwitcher() {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [highlight, setHighlight] = useState(0);
  const contentRef = useRef<HTMLDivElement>(null);
  const cycledRef = useRef(false);
  const threads = useInProgressThreads();
  const openThread = useOpenThread();
  const routeTarget = useThreadRouteTarget();
  const currentKey = routeTarget?.kind === "server" ? scopedThreadKey(routeTarget.threadRef) : null;

  const results = switcherOrder(threads, currentKey).filter((thread) =>
    matchesQuery(query, thread.title, thread.project?.title ?? ""),
  );
  const index = Math.min(highlight, Math.max(results.length - 1, 0));

  const close = () => {
    setOpen(false);
    setQuery("");
    setHighlight(0);
    cycledRef.current = false;
  };
  const choose = (position: number) => {
    const thread = results[position];
    close();
    if (thread) openThread(thread.ref);
  };

  const onKeyDown = useEffectEvent((event: globalThis.KeyboardEvent) => {
    if (!isSwitcherKey(event)) return;
    event.preventDefault();
    event.stopPropagation();
    if (!open) {
      // Start on the chat after the one you are in, so Enter changes chat.
      setHighlight(results[0]?.key === currentKey && results.length > 1 ? 1 : 0);
      setOpen(true);
      return;
    }
    cycledRef.current = true;
    setHighlight((value) => (results.length === 0 ? 0 : (value + 1) % results.length));
  });
  const onKeyUp = useEffectEvent((event: globalThis.KeyboardEvent) => {
    const modifier = isMac ? "Meta" : "Control";
    if (open && cycledRef.current && event.key === modifier) choose(index);
  });
  const onPointerDown = useEffectEvent((event: PointerEvent) => {
    if (!open || !(event.target instanceof Node)) return;
    if (!contentRef.current?.contains(event.target)) close();
  });
  // oxlint-disable-next-line t3code/no-unreasoned-state-sync -- global shortcut and outside-tap listeners, attached once
  useEffect(() => {
    const pointer = (event: PointerEvent) => onPointerDown(event);
    document.addEventListener("pointerdown", pointer, true);
    const down = (event: globalThis.KeyboardEvent) => onKeyDown(event);
    const up = (event: globalThis.KeyboardEvent) => onKeyUp(event);
    window.addEventListener("keydown", down, true);
    window.addEventListener("keyup", up, true);
    return () => {
      window.removeEventListener("keydown", down, true);
      window.removeEventListener("keyup", up, true);
      document.removeEventListener("pointerdown", pointer, true);
    };
  }, []);

  const onInputKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      const step = event.key === "ArrowDown" ? 1 : -1;
      if (results.length > 0) setHighlight((index + step + results.length) % results.length);
    } else if (event.key === "Enter") {
      event.preventDefault();
      choose(index);
    }
  };

  return (
    <CommandDialog open={open} onOpenChange={(next) => (next ? setOpen(true) : close())}>
      {open ? (
        <CommandDialogPopup
          aria-label="Chats in progress"
          className="overflow-hidden"
          onBackdropPointerDown={close}
        >
          <div ref={contentRef}>
            <div className="flex items-center gap-2 border-b px-4 py-3">
              <SearchIcon aria-hidden className="size-4 shrink-0 text-muted-foreground" />
              <input
                autoFocus
                role="combobox"
                aria-expanded
                aria-controls="fork-in-progress-results"
                aria-activedescendant={
                  results[index] ? `fork-in-progress-${results[index].key}` : undefined
                }
                aria-label="Search chats in progress"
                placeholder="Chats in progress…"
                value={query}
                onChange={(event) => {
                  setQuery(event.target.value);
                  setHighlight(0);
                }}
                onKeyDown={onInputKeyDown}
                className="min-w-0 flex-1 bg-transparent text-sm outline-none placeholder:text-placeholder"
              />
              <Kbd>{isMac ? "⌘E" : "Ctrl E"}</Kbd>
            </div>
            <ul
              id="fork-in-progress-results"
              role="listbox"
              aria-label="Chats in progress"
              className="flex max-h-80 flex-col overflow-y-auto p-2"
            >
              {results.length === 0 && (
                <li className="px-2 py-6 text-center text-sm text-muted-foreground">
                  {threads.length === 0 ? "No chats in progress" : "No matches"}
                </li>
              )}
              {results.map((thread, position) => (
                <li
                  key={thread.key}
                  id={`fork-in-progress-${thread.key}`}
                  role="option"
                  aria-selected={position === index}
                  onPointerMove={() => setHighlight(position)}
                  onClick={() => choose(position)}
                  className={cn(
                    "flex h-9 cursor-pointer items-center gap-2.5 rounded-lg px-2 text-sm",
                    position === index && "bg-(--contrast-command-highlight)",
                  )}
                >
                  <InProgressDot status={thread.status} />
                  {thread.project && (
                    <ProjectFavicon project={thread.project} className="size-4 shrink-0" />
                  )}
                  <span className="min-w-0 flex-1 truncate">{thread.title}</span>
                  {thread.key === currentKey && (
                    <span className="shrink-0 text-xs text-muted-foreground">Current</span>
                  )}
                  <span className="max-w-[35%] shrink-0 truncate text-xs text-muted-foreground">
                    {thread.project?.title}
                    {thread.status ? ` · ${ACTIVITY_LABEL[thread.status]}` : ""}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        </CommandDialogPopup>
      ) : null}
    </CommandDialog>
  );
}
