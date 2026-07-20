import type { RecordRepositoryPort, MaskResult } from "../domain";
import { ensure, type QueryResult, type RecordDraft, type RecordUpdate, type SampleRecord } from "../domain";

/** Evaluate a pathology image → return mask result */
export type EvaluatePathologyFn = (
  imagePath: string,
  outputDir: string,
  record: RecordDraft
) => MaskResult | Promise<MaskResult>;

export const createRecord = async (
  payload: RecordDraft,
  repository: Pick<RecordRepositoryPort, "create">,
  evaluate: EvaluatePathologyFn,
  outputDir: string
): Promise<SampleRecord> => {
  ensure(Boolean(payload.sampleId), "sampleId is required");
  ensure(Boolean(payload.instituteName), "instituteName is required");
  ensure(Boolean(payload.imagePath), "imagePath is required");
  const maskResult = await evaluate(payload.imagePath, outputDir, payload);
  return repository.create(payload, maskResult);
};

export const listRecords = async (
  params: {
    instituteName: string;
    page: number;
    pageSize: number;
    deletedOnly?: boolean;
    searchKeyword?: string;
  },
  repository: Pick<RecordRepositoryPort, "list">
): Promise<QueryResult<SampleRecord>> => {
  ensure(Boolean(params.instituteName), "instituteName is required");
  return repository.list(params);
};

export const deleteRecords = async (
  uuids: string[],
  repository: Pick<RecordRepositoryPort, "deleteByUuids">
): Promise<boolean> => {
  ensure(uuids.length > 0, "uuids is required");
  return repository.deleteByUuids(uuids);
};

export const updateRecord = async (
  payload: RecordUpdate,
  repository: Pick<RecordRepositoryPort, "update">
): Promise<boolean> => {
  ensure(Boolean(payload.uuid), "uuid is required");
  ensure(Boolean(payload.sampleId), "sampleId is required");
  ensure(Boolean(payload.instituteName), "instituteName is required");
  return repository.update(payload);
};
