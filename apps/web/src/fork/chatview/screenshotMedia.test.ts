import { describe, expect, it } from "vite-plus/test";

import { loneImageFrameSize } from "../../components/chat/TimelineUserMessageRow.logic";
import {
  SCREENSHOT_MAX_HEIGHT_PX,
  TILED_SCREENSHOT_CLASS_NAME,
  composerThumbnailSize,
  screenshotColumns,
  screenshotGridClassName,
} from "./screenshotMedia";

describe("screenshotMedia", () => {
  it("never crops a screenshot", () => {
    expect(TILED_SCREENSHOT_CLASS_NAME).toContain("object-contain");
    expect(TILED_SCREENSHOT_CLASS_NAME).not.toContain("object-cover");
    expect(TILED_SCREENSHOT_CLASS_NAME).toContain("h-auto");
    expect(TILED_SCREENSHOT_CLASS_NAME).toContain(`max-h-[${SCREENSHOT_MAX_HEIGHT_PX}px]`);
  });

  it("lets a lone screenshot grow to the fork's height, keeping its shape", () => {
    expect(loneImageFrameSize({ width: 2000, height: 1000 })).toEqual({
      width: 2 * SCREENSHOT_MAX_HEIGHT_PX,
      height: SCREENSHOT_MAX_HEIGHT_PX,
    });
  });

  it("puts several screenshots side by side", () => {
    expect(screenshotColumns(1)).toBe(1);
    expect(screenshotColumns(2)).toBe(2);
    expect(screenshotColumns(3)).toBe(3);
    expect(screenshotColumns(4)).toBe(2);
    expect(screenshotColumns(5)).toBe(3);
    expect(screenshotGridClassName(2)).toContain("grid-cols-2");
    expect(screenshotGridClassName(3)).toContain("grid-cols-3");
    expect(screenshotGridClassName(2)).toContain("items-start");
  });

  it("keeps the composer thumbnail in the image's own shape", () => {
    expect(composerThumbnailSize(2000, 1034)).toEqual({ width: 512, height: 265 });
    expect(composerThumbnailSize(800, 2400)).toEqual({ width: 171, height: 512 });
    expect(composerThumbnailSize(300, 200)).toEqual({ width: 300, height: 200 });
    expect(composerThumbnailSize(0, 200)).toBeNull();
  });
});
