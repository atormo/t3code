import type { EnvironmentThreadShell } from "@t3tools/client-runtime/state/models";
import { ChevronDownIcon, FolderIcon, FolderOpenIcon } from "lucide-react";
import { type CSSProperties, memo, type ReactNode } from "react";

import { cn } from "../../lib/utils";
import { readLocalApi } from "../../localApi";
import { CARD_COLORS, type CardColor, cardColorHex } from "./cards.logic";
import { useSidebarCardsStore } from "./cardsStore";
import { StatusCounts } from "./SidebarProjectsHeader";

/** A rounded, softly tinted box around an area or a project with subprojects. */
export function SidebarCard(props: { cardId: string; children: ReactNode }) {
  const color = useSidebarCardsStore((state) => state.colors[props.cardId]);
  const hex = cardColorHex(color);
  return (
    <li className="list-none">
      <div
        data-fork-card=""
        data-tinted={hex === null ? undefined : ""}
        style={hex === null ? undefined : ({ "--fork-card": hex } as CSSProperties)}
      >
        <ul>{props.children}</ul>
      </div>
    </li>
  );
}

let swatches: Map<string, string> | null = null;
/** Small round PNGs for the color menu. */
function swatchFor(hex: string): string | undefined {
  if (typeof document === "undefined") return undefined;
  swatches ??= new Map();
  const cached = swatches.get(hex);
  if (cached) return cached;
  const canvas = document.createElement("canvas");
  canvas.width = 32;
  canvas.height = 32;
  const context = canvas.getContext("2d");
  if (!context) return undefined;
  context.fillStyle = hex;
  context.beginPath();
  context.arc(16, 16, 12, 0, Math.PI * 2);
  context.fill();
  const url = canvas.toDataURL("image/png");
  swatches.set(hex, url);
  return url;
}

const COLOR_PREFIX = "card-color:";

/** "Card color" entries for a context menu, the current one checked. */
export function cardColorMenuItems(cardId: string) {
  const current = useSidebarCardsStore.getState().colors[cardId];
  return [
    ...CARD_COLORS.map((color) => {
      const iconImage = swatchFor(color.hex);
      return {
        id: `${COLOR_PREFIX}${color.id}`,
        label: color.label,
        checked: current === color.id,
        ...(iconImage ? { iconImage } : {}),
      };
    }),
    {
      id: `${COLOR_PREFIX}none`,
      label: "No color",
      checked: current === undefined,
      separatorBefore: true,
    },
  ];
}

/** Applies a choice from `cardColorMenuItems`; false when the choice was something else. */
export function applyCardColorChoice(cardId: string, choice: string): boolean {
  if (!choice.startsWith(COLOR_PREFIX)) return false;
  const color = choice.slice(COLOR_PREFIX.length);
  useSidebarCardsStore.getState().setColor(cardId, color === "none" ? null : (color as CardColor));
  return true;
}

async function showCardColorMenu(cardId: string, position: { x: number; y: number }) {
  const api = readLocalApi();
  if (!api) return;
  const choice = await api.contextMenu
    .show(
      [{ id: "card-color", label: "Card color", children: cardColorMenuItems(cardId) }],
      position,
    )
    .catch(() => null);
  if (choice) applyCardColorChoice(cardId, choice);
}

/** An area's header inside its card: the ~/dev folder name, what its threads are doing. */
export const SidebarAreaHeader = memo(function SidebarAreaHeader(props: {
  area: string;
  name: string;
  projectCount: number;
  threads: readonly EnvironmentThreadShell[];
}) {
  const collapsed = useSidebarCardsStore((state) => state.collapsed[props.area] === true);
  const toggle = useSidebarCardsStore((state) => state.toggle);
  const Icon = collapsed ? FolderIcon : FolderOpenIcon;
  return (
    <li className="list-none" data-testid="sidebar-area">
      <button
        type="button"
        role="treeitem"
        tabIndex={-1}
        data-sidebar-row={`fork-area:${props.area}`}
        aria-expanded={!collapsed}
        onClick={() => toggle(props.area)}
        onContextMenu={(event) => {
          event.preventDefault();
          void showCardColorMenu(props.area, { x: event.clientX, y: event.clientY });
        }}
        className="flex h-8 w-full cursor-pointer items-center gap-2 rounded-(--control-radius) px-(--sidebar-row-content-inset) text-left outline-none hover:bg-sidebar-row-hover focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring"
      >
        <Icon aria-hidden data-fork-card-icon="" className="size-4 shrink-0" />
        <span className="min-w-0 truncate text-sm font-semibold text-sidebar-foreground">
          {props.name}
        </span>
        <span className="flex min-w-0 flex-1 items-center justify-end gap-2">
          {collapsed && <StatusCounts threads={props.threads} />}
        </span>
        <span className="shrink-0 text-xs tabular-nums text-sidebar-muted-foreground">
          {props.projectCount}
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
