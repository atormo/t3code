import { describe, expect, it, vi } from "vite-plus/test";
import { userEvent } from "vite-plus/test/browser";

import "~/index.css";
import { render } from "../../../test/render";
import { CopyableInlineCode } from "./CopyableInlineCode";

describe("CopyableInlineCode", () => {
  it("copies its text on click and says so", async () => {
    const writeText = vi.spyOn(navigator.clipboard, "writeText").mockResolvedValue();
    await using screen = await render(
      <p>
        Open{" "}
        <CopyableInlineCode text="http://localhost:3015/es">
          http://localhost:3015/es
        </CopyableInlineCode>
      </p>,
      { router: false },
    );

    await userEvent.click(screen.getByRole("button", { name: "Copy http://localhost:3015/es" }));
    await expect
      .element(screen.getByRole("button", { name: "Copied http://localhost:3015/es" }))
      .toBeInTheDocument();
    expect(writeText).toHaveBeenCalledWith("http://localhost:3015/es");
    writeText.mockRestore();
  });
});
