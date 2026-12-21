import { CheckIcon } from "lucide-react";
import type { ComponentProps } from "react";

import { useCopyToClipboard } from "../../hooks/useCopyToClipboard";
import { cn } from "../../lib/utils";
import { toastManager } from "../../components/ui/toast";
import "./copyableInlineCode.css";

const COPIED_MS = 1200;

/**
 * Inline code in a chat message copies itself on click (a URL, a command, a port), so it never
 * has to be selected by hand. A short tick confirms the copy.
 */
export function CopyableInlineCode({
  text,
  className,
  children,
  ...props
}: ComponentProps<"code"> & { text: string }) {
  const { copyToClipboard, isCopied } = useCopyToClipboard<void>({
    timeout: COPIED_MS,
    onError: (error) =>
      toastManager.add({ type: "error", title: "Could not copy", description: error.message }),
  });
  return (
    <button
      type="button"
      data-fork-copy-code=""
      aria-label={isCopied ? `Copied ${text}` : `Copy ${text}`}
      onClick={(event) => {
        event.stopPropagation();
        copyToClipboard(text.trim(), undefined);
      }}
      className="outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset"
    >
      <code
        {...props}
        className={cn(
          className,
          "transition-colors hover:brightness-125",
          isCopied && "text-success",
        )}
      >
        {children}
        {isCopied && <CheckIcon aria-hidden className="ms-1 inline size-[0.9em] align-[-0.1em]" />}
      </code>
    </button>
  );
}
