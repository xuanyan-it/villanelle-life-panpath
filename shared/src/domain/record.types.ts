import { z } from "zod";
import type { QueryResult } from "./common.types";

export const GenderSchema = z.enum(["n/a", "f", "m"]);
export type Gender = z.infer<typeof GenderSchema>;
export const Gender = {
  None: "n/a",
  Female: "f",
  Male: "m"
} as const satisfies Record<string, Gender>;

export const SampleTypeSchema = z.enum(["q", "r"]);
export type SampleType = z.infer<typeof SampleTypeSchema>;
export const SampleType = {
  QualityContral: "q",
  Regular: "r"
} as const satisfies Record<string, SampleType>;

// === 泛病理：图片与分割结果类型 ===

export const PathologyImageSchema = z.object({
  originalPath: z.string(),
  originalFilename: z.string(),
  mimeType: z.string(),
  fileSize: z.number().int().optional(),
});
export type PathologyImage = z.infer<typeof PathologyImageSchema>;

export const MaskResultSchema = z.object({
  maskPath: z.string(),
  maskFormat: z.string().default("png"),
  overlayPath: z.string().optional(),
  metadata: z.record(z.string(), z.unknown()).optional(),
});
export type MaskResult = z.infer<typeof MaskResultSchema>;

export const EvaluationStatusSchema = z.enum([
  "pending",
  "evaluating",
  "succeeded",
  "failed"
]);
export type EvaluationStatus = z.infer<typeof EvaluationStatusSchema>;

// === 泛病理 Record 类型 ===

export const RecordDraftSchema = z.object({
  hospitalName: z.string(),
  doctorName: z.string(),
  patientName: z.string(),
  patientAge: z.string(),
  patientGender: z.string(),
  sampleId: z.string(),
  sampleType: z.string(),
  samplingDate: z.string(),
  receptionDate: z.string(),
  testDate: z.string(),
  testerName: z.string(),
  otherInfo: z.string(),
  instituteName: z.string(),
  // 病理图片（泛病理）
  imagePath: z.string(),
  imageFilename: z.string(),
  imageMimeType: z.string(),
});
export type RecordDraft = z.infer<typeof RecordDraftSchema>;

export const SampleRecordSchema = RecordDraftSchema.extend({
  id: z.number().int(),
  uuid: z.string(),
  checkerName: z.string(),
  reviewerName: z.string(),
  // Mask 分割结果（推理完成后填充）
  maskPath: z.string().nullable(),
  overlayPath: z.string().nullable(),
  maskMetadata: z.record(z.string(), z.unknown()).nullable(),
  evaluationStatus: EvaluationStatusSchema,
  isDeleted: z.number().int()
});
export type SampleRecord = z.infer<typeof SampleRecordSchema>;
export type RecordUpdate = Omit<SampleRecord, "id" | "checkerName">;

export interface RecordRepositoryPort {
  list(params: {
    instituteName: string;
    page: number;
    pageSize: number;
    deletedOnly?: boolean;
    searchKeyword?: string;
  }): Promise<QueryResult<SampleRecord>>;
  create(payload: RecordDraft, maskResult?: MaskResult | null): Promise<SampleRecord>;
  update(payload: RecordUpdate): Promise<boolean>;
  updateMaskResult(uuid: string, maskResult: MaskResult): Promise<boolean>;
  deleteByUuids(uuids: string[]): Promise<boolean>;
}
