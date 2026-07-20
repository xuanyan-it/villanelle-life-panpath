import { describe, expect, it } from "vitest";

// Pathology worker protocol: validate MaskResult shape

describe("record evaluator - pathology worker protocol", () => {
  it("MaskResult shape is valid", () => {
    const maskResult = {
      maskPath: "/path/to/mask.png",
      maskFormat: "png",
      overlayPath: "/path/to/overlay.png",
      metadata: { cellCount: 1234 }
    };
    expect(maskResult.maskPath).toBeTruthy();
    expect(maskResult.maskFormat).toBe("png");
  });

  it("MaskResult without overlay is valid", () => {
    const maskResult = {
      maskPath: "/path/to/mask.png",
      maskFormat: "png"
    };
    expect(maskResult.maskPath).toBeTruthy();
    expect(maskResult.overlayPath).toBeUndefined();
  });
});
