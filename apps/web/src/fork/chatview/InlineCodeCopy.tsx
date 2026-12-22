import { useEffect } from "react";

import { toastManager } from "../../components/ui/toast";
import { writeTextToClipboard } from "../../hooks/useCopyToClipboard";
import "./copyableInlineCode.css";

const COPIED_MS = 1200;
/** Inline code in a chat message: not a code block, and not a link or a file chip. */
const INLINE_CODE = ".chat-markdown code:not(pre code, a code, .chat-markdown-file-link code)";

/**
 * Inline code in a chat message copies itself on click (a URL, a command, a port), so it
 * never has to be selected by hand. One listener on the document handles every message, so
 * the messages' HTML stays as the renderer drew it. Dragging to select text still selects.
 */
export function InlineCodeCopy() {
  // oxlint-disable-next-line t3code/no-unreasoned-state-sync -- one document listener, attached once
  useEffect(() => {
    const onClick = (event: MouseEvent) => {
      if (event.button !== 0 || !(event.target instanceof Element)) return;
      const code = event.target.closest<HTMLElement>(INLINE_CODE);
      if (!code) return;
      if (!document.getSelection()?.isCollapsed) return;
      const text = code.textContent?.trim() ?? "";
      if (!text) return;
      void writeTextToClipboard(text).then(
        (copied) => {
          if (!copied) return;
          code.dataset.forkCopied = "";
          window.setTimeout(() => delete code.dataset.forkCopied, COPIED_MS);
        },
        (error: unknown) =>
          toastManager.add({
            type: "error",
            title: "Could not copy",
            description: error instanceof Error ? error.message : String(error),
          }),
      );
    };
    document.addEventListener("click", onClick);
    return () => document.removeEventListener("click", onClick);
  }, []);
  return null;
}
