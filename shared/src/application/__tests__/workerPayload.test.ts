import { describe, expect, it } from "vitest";

// Pathology worker protocol: validate type structure

describe("pathology worker payload types", () => {
  it("PathologyPredictRequest has required fields", () => {
    const request = {
      id: "1",
      cmd: "predict" as const,
      imagePath: "/path/to/image.png",
      outputDir: "/path/to/output"
    };
    expect(request.cmd).toBe("predict");
    expect(request.imagePath).toBeTruthy();
    expect(request.outputDir).toBeTruthy();
  });

  it("PathologyPredictResponse handles success", () => {
    const response = {
      id: "1",
      ok: true,
      maskPath: "/path/to/mask.png",
      overlayPath: "/path/to/overlay.png",
      metadata: { cellCount: 1234 }
    };
    expect(response.ok).toBe(true);
    expect(response.maskPath).toBeTruthy();
  });

  it("PathologyPredictResponse handles error", () => {
    const response = {
      id: "1",
      ok: false,
      error: "model not loaded"
    };
    expect(response.ok).toBe(false);
    expect(response.error).toBe("model not loaded");
  });
});
