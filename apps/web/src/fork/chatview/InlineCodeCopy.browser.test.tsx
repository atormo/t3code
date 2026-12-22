import { describe, expect, it, vi } from "vite-plus/test";
import { userEvent } from "vite-plus/test/browser";

import "~/index.css";
import { render } from "../../../test/render";
import ChatMarkdown from "../../components/ChatMarkdown";
import { InlineCodeCopy } from "./InlineCodeCopy";

describe("InlineCodeCopy", () => {
  it("copies inline code in a chat message on click, and leaves code blocks alone", async () => {
    const writeText = vi.spyOn(navigator.clipboard, "writeText").mockResolvedValue();
    await using screen = await render(
      <>
        <InlineCodeCopy />
        <ChatMarkdown
          cwd={undefined}
          text={"Open `http://localhost:3015/es` now.\n\n```sh\npnpm dev\n```"}
        />
      </>,
      { router: false },
    );

    const code = screen.getByText("http://localhost:3015/es");
    await userEvent.click(code);
    expect(writeText).toHaveBeenCalledWith("http://localhost:3015/es");
    await vi.waitFor(() => expect(code.element().hasAttribute("data-fork-copied")).toBe(true));

    writeText.mockClear();
    await userEvent.click(screen.getByText("pnpm dev"));
    expect(writeText).not.toHaveBeenCalled();
    writeText.mockRestore();
  });
});
