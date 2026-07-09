import type {
  BaseResponse as SharedBaseResponse,
  QueryResponseData as SharedQueryResponseData
} from "@thyromet/shared/contracts";
import type {
  BaseRecordCreateRequest,
  BaseRecordResponse
} from "@thyromet/shared/contracts/base";
import {
  Gender as DomainGender,
  SampleType as DomainSampleType
} from "@thyromet/shared/domain";
import type {
  Gender as DomainGenderValue,
  SampleType as DomainSampleTypeValue
} from "@thyromet/shared/domain";

export type BaseResponse<T = any, D = any> = SharedBaseResponse<T, D>;
export type QueryResponseData<T = any> = SharedQueryResponseData<T>;

export const Gender = DomainGender;
export type Gender = DomainGenderValue;

export const SampleType = DomainSampleType;
export type SampleType = DomainSampleTypeValue;

export enum NewMissionType {
  AddOne = "addOne",
  ImportMany = "importMany",
}

export type SampleRecord = BaseRecordResponse;
export type SampleRecordRequestPayload = BaseRecordCreateRequest;
export type SampleRecordResponsePayload = SampleRecord;
