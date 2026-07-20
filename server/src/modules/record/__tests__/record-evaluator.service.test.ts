import { describe, expect, it, vi } from "vitest";

const resolveServerModelDirMock = vi.fn();
const loadServerModelConfigMock = vi.fn();

vi.mock("../../model/model-config", () => ({
  resolveServerModelDir: (...args: unknown[]) => resolveServerModelDirMock(...args),
  loadServerModelConfig: (...args: unknown[]) => loadServerModelConfigMock(...args),
}));

import { PythonRecordEvaluator } from "../record-evaluator";

describe("PythonRecordEvaluator (pathology)", () => {
  it("evaluates image and returns MaskResult", async () => {
    const config = {
      get: vi.fn((key: string) => {
        if (key === "SERVICE_PYTHON_CMD") return "python3";
        return undefined;
      }),
    } as any;
    resolveServerModelDirMock.mockReturnValue("/models");
    loadServerModelConfigMock.mockReturnValue({ modelVersion: "PATH-1.0" });

    const evaluator = new PythonRecordEvaluator(config);
    const start = vi.fn().mockResolvedValue(undefined);
    const request = vi.fn().mockResolvedValue({
      maskPath: "/output/mask.png",
      maskFormat: "png",
      overlayPath: "/output/overlay.png",
      metadata: { cellCount: 42 }
    });
    const stop = vi.fn();
    (evaluator as any).workerClient = { start, request, stop };

    const result = await evaluator.evaluate("/uploads/img.png", "/uploads/output", {
      imagePath: "/uploads/img.png",
      imageFilename: "img.png",
      imageMimeType: "image/png",
      sampleId: "S-001",
      sampleType: "r",
      patientGender: "f",
      instituteName: "Demo",
      hospitalName: "Demo",
      doctorName: "",
      patientName: "",
      patientAge: "",
      samplingDate: "",
      receptionDate: "",
      testDate: "",
      testerName: "",
      otherInfo: ""
    });

    expect(result.maskPath).toBe("/output/mask.png");
    expect(result.overlayPath).toBe("/output/overlay.png");
    expect(start).toHaveBeenCalledWith("python3", ["-u", expect.stringContaining("worker.py")]);
  });
});
