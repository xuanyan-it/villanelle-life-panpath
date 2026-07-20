import type { SampleRecordRequestPayload } from "../../types";
export type QualityControlType = "positive" | "negative";
export interface SampleRecordInputFieldType {
  name: string;
  label: string;
  valuePresentation?: Record<string, string>;
}
export type SampleRecordFormItems = Record<string, SampleRecordInputFieldType>;
export type FormFieldType = Omit<
  SampleRecordRequestPayload,
  | "instituteName"
  | "hospitalName"
  | "testDate"
  | "sampleType"
  | "evaluationAsync"
  | "evaluationJobUuid"
  // Pathology-specific: image fields are handled via file upload, not form data
  | "imagePath"
  | "imageFilename"
  | "imageMimeType"
> & { sampleType: SampleRecordRequestPayload["sampleType"] | "" };
