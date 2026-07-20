import { z } from "zod";
import { randomUUID } from "node:crypto";
import path from "node:path";
import fs from "node:fs";
import {
  Body,
  ConflictException,
  Controller,
  Get,
  HttpCode,
  Inject,
  InternalServerErrorException,
  Req,
  Param,
  Post,
  Patch,
  Query,
  Res,
  ServiceUnavailableException,
  UploadedFile,
  UseInterceptors
} from "@nestjs/common";
import { FileInterceptor } from "@nestjs/platform-express";
import type { Response } from "express";
import { SharedClientErrorMessage } from "@thyromet/shared/contracts";

import {
  type ServerRecordCreateRequest,
  type ServerRecordDeleteRequest,
  type ServerRecordListRequest,
  type ServerRecordUpdateRequest,
  ServerRecordDeleteRequestSchema,
  ServerRecordListRequestSchema,
  ServerRecordUpdateRequestSchema,
  ServerEvaluationJobCancelRequestSchema,
  ServerEvaluationJobStatusRequestSchema,
  ServerBatchEnqueueEvaluationJobRequestSchema,
  type ServerBatchEnqueueEvaluationJobRequest
} from "../../contracts/request.schemas";
import {
  ServerDeleteSuccessEnvelopeSchema,
  type ServerRecord,
  ServerRecordSchema,
  ServerRecordQuerySchema,
  ServerEvaluationJobStatusResponseSchema,
  ServerBatchEnqueueEvaluationJobResponseSchema,
  ServerActiveEvaluationJobsResponseSchema
} from "../../contracts/response.schemas";

import { ok } from "../../common/envelope/response";
import { ZodValidationPipe } from "../../common/http/pipes/zod-validation.pipe";
import type { RecordDraft } from "@thyromet/shared/domain";

import { RecordService } from "./record.service";

const asString = (value: unknown): string => (typeof value === "string" ? value : "");
const toRecordResponse = <T extends { id?: number; checkerName?: string }>(record: T): ServerRecord | null => {
  const { id: _id, checkerName: _checkerName, ...rest } = record as any;
  const parsed = ServerRecordSchema.safeParse(rest);
  return parsed.success ? parsed.data : null;
};

type RecordListBody = ServerRecordListRequest;
type RecordCreateBody = ServerRecordCreateRequest;
type RecordDeleteBody = ServerRecordDeleteRequest;
type RecordUpdateBody = ServerRecordUpdateRequest;
type BatchEnqueueBody = ServerBatchEnqueueEvaluationJobRequest;

const ActiveJobsQuerySchema = z.object({
  instituteName: z.string().trim().min(1)
});

const CancelEvaluationJobPatchBodySchema = z.object({
  cancelRequested: z.boolean()
});

@Controller("/api/record")
export class RecordController {
  constructor(@Inject(RecordService) private readonly recordService: RecordService) {}

  @Post("/list")
  @HttpCode(200)
  async recordList(@Body(new ZodValidationPipe(ServerRecordListRequestSchema)) body: RecordListBody) {
    const listed = await this.recordService.listRecords({
      instituteName: body.instituteName,
      page: body.page ?? 1,
      pageSize: body.pageSize ?? 10,
      deletedOnly: Boolean(body.deletedOnly),
      searchKeyword: body.searchKeyword
    });
    const result = listed.result
      .map((item) => toRecordResponse(item))
      .filter((item): item is ServerRecord => item !== null);
    return ok(
      {
        total: listed.total,
        result
      },
      "",
      ServerRecordQuerySchema
    );
  }

  @Post("/create")
  @HttpCode(200)
  @UseInterceptors(FileInterceptor("image", { limits: { fileSize: 50 * 1024 * 1024 } }))
  async recordCreate(
    @Req() req: any,
    @UploadedFile() file: any,
    @Body() body: any
  ) {
    if (!file) {
      throw new ConflictException("image file is required");
    }

    // Parse JSON metadata from form field
    let metadata: RecordCreateBody;
    try {
      metadata = typeof body.metadata === "string" ? JSON.parse(body.metadata) : body;
    } catch {
      throw new ConflictException("invalid metadata JSON");
    }

    // Save uploaded image to storage
    const instituteName = metadata.instituteName;
    const recordUuid = randomUUID();
    const uploadsRoot = path.resolve(process.cwd(), "uploads");
    const recordDir = path.join(uploadsRoot, instituteName, recordUuid);
    fs.mkdirSync(recordDir, { recursive: true });

    const imageExt = path.extname(file.originalname) || ".png";
    const imageFilename = `${recordUuid}${imageExt}`;
    const imagePath = path.join(recordDir, imageFilename);
    fs.writeFileSync(imagePath, file.buffer);

    const recordDraft: RecordDraft = {
      hospitalName: metadata.hospitalName,
      doctorName: asString(metadata.doctorName),
      patientName: asString(metadata.patientName),
      patientAge: asString(metadata.patientAge),
      patientGender: asString(metadata.patientGender),
      sampleId: metadata.sampleId,
      sampleType: metadata.sampleType,
      samplingDate: metadata.samplingDate,
      receptionDate: metadata.receptionDate,
      testDate: metadata.testDate,
      testerName: metadata.testerName,
      otherInfo: asString(metadata.otherInfo),
      instituteName,
      imagePath,
      imageFilename: file.originalname,
      imageMimeType: file.mimetype
    };

    let record;
    try {
      if (metadata.evaluationAsync) {
        const jobUuid = metadata.evaluationJobUuid ?? randomUUID();
        const createdByUsername: string = req?.authUser?.username;
        if (!createdByUsername) {
          throw new ConflictException("missing auth user");
        }
        const outputDir = path.join(recordDir, "output");
        await this.recordService.createAndRunSingleEvaluationJob({
          jobUuid,
          instituteName,
          createdByUsername,
          recordDraft,
          outputDir
        });
        record = {
          id: undefined,
          uuid: jobUuid,
          checkerName: "",
          ...recordDraft,
          maskPath: null,
          overlayPath: null,
          maskMetadata: null,
          evaluationStatus: "pending" as const,
          reviewerName: "",
          isDeleted: 0
        };
      } else {
        record = await this.recordService.createRecord(recordDraft);
      }
    } catch (error) {
      if (error instanceof Error && error.message === SharedClientErrorMessage.workerNotReady) {
        throw new ServiceUnavailableException(SharedClientErrorMessage.workerNotReady);
      }
      throw error;
    }
    const response = toRecordResponse(record);
    if (!response) {
      throw new InternalServerErrorException(SharedClientErrorMessage.invalidRecordShape);
    }
    return ok(response, "", ServerRecordSchema);
  }

  /** Serve original pathology image */
  @Get("/:uuid/image")
  async getRecordImage(@Param("uuid") uuid: string, @Res() res: Response) {
    // Simplified: find record by uuid and stream its image
    // For MVP, we assume the image path is known; in production, look up from DB
    const uploadsRoot = path.resolve(process.cwd(), "uploads");
    // Search recursively for the image file
    const searchDir = (dir: string): string | null => {
      if (!fs.existsSync(dir)) return null;
      const entries = fs.readdirSync(dir, { withFileTypes: true });
      for (const entry of entries) {
        const fullPath = path.join(dir, entry.name);
        if (entry.isDirectory()) {
          const found = searchDir(fullPath);
          if (found) return found;
        } else if (entry.name.startsWith(uuid) && /\.(png|jpg|jpeg|tiff?|bmp|webp)$/i.test(entry.name)) {
          return fullPath;
        }
      }
      return null;
    };
    const imagePath = searchDir(uploadsRoot);
    if (!imagePath || !fs.existsSync(imagePath)) {
      return res.status(404).json({ ok: false, error: "image not found" });
    }
    const ext = path.extname(imagePath).toLowerCase();
    const mimeMap: Record<string, string> = {
      ".png": "image/png", ".jpg": "image/jpeg", ".jpeg": "image/jpeg",
      ".tiff": "image/tiff", ".tif": "image/tiff", ".bmp": "image/bmp", ".webp": "image/webp"
    };
    res.setHeader("Content-Type", mimeMap[ext] ?? "application/octet-stream");
    fs.createReadStream(imagePath).pipe(res);
  }

  /** Serve mask image */
  @Get("/:uuid/mask")
  async getRecordMask(@Param("uuid") uuid: string, @Res() res: Response) {
    const uploadsRoot = path.resolve(process.cwd(), "uploads");
    const searchDir = (dir: string): string | null => {
      if (!fs.existsSync(dir)) return null;
      const entries = fs.readdirSync(dir, { withFileTypes: true });
      for (const entry of entries) {
        const fullPath = path.join(dir, entry.name);
        if (entry.isDirectory() && entry.name === "output") {
          const maskPath = path.join(fullPath, "mask.png");
          if (fs.existsSync(maskPath)) return maskPath;
          // Also check overlay
          const overlayPath = path.join(fullPath, "overlay.png");
          if (fs.existsSync(overlayPath)) return overlayPath;
        }
        if (entry.isDirectory()) {
          const found = searchDir(fullPath);
          if (found) return found;
        }
      }
      return null;
    };
    const maskPath = searchDir(uploadsRoot);
    if (!maskPath || !fs.existsSync(maskPath)) {
      return res.status(404).json({ ok: false, error: "mask not found" });
    }
    res.setHeader("Content-Type", "image/png");
    fs.createReadStream(maskPath).pipe(res);
  }

  /**
   * Batch enqueue（批量入队）：
   * - 创建 N 条 record（result=""）
   * - 插入一个 evaluation_job + N 个 evaluation_job_item
   * - 若已有 active job，则返回 409 Conflict（需客户端先显式 PATCH cancel 并等待进入 cancelled）
   */
  @Post("/evaluation-jobs")
  @HttpCode(200)
  async batchEnqueueEvaluationJobs(
    @Req() req: any,
    @Body(new ZodValidationPipe(ServerBatchEnqueueEvaluationJobRequestSchema)) input: BatchEnqueueBody
  ) {
    const createdByUsername: string = req?.authUser?.username;
    if (!createdByUsername) {
      throw new ConflictException(SharedClientErrorMessage.missingAccessToken);
    }

    const instituteName = input.instituteName;

    const activeJobUuid = await this.recordService.findActiveEvaluationJobUuid({
      createdByUsername,
      instituteName
    });
    if (activeJobUuid) {
      throw new ConflictException("active evaluation job already exists, cancel it first");
    }

    const recordDrafts = input.records.map((r) => ({
      hospitalName: r.hospitalName,
      doctorName: asString(r.doctorName),
      patientName: asString(r.patientName),
      patientAge: asString(r.patientAge),
      patientGender: r.patientGender,
      sampleId: r.sampleId,
      sampleType: r.sampleType,
      samplingDate: r.samplingDate,
      receptionDate: r.receptionDate,
      testDate: r.testDate,
      testerName: r.testerName,
      otherInfo: asString(r.otherInfo),
      instituteName,
      imagePath: "",
      imageFilename: "",
      imageMimeType: "",
    }));

    const jobUuid = await this.recordService.createAndRunBatchEvaluationJob({
      instituteName,
      createdByUsername,
      recordDrafts,
      evaluationJobStart: input.evaluationJobStart
    });

    return ok({ jobUuid }, "", ServerBatchEnqueueEvaluationJobResponseSchema);
  }

  @Get("/evaluation-jobs/active")
  @HttpCode(200)
  async activeEvaluationJobs(
    @Req() req: any,
    @Query("instituteName") instituteNameRaw: unknown
  ) {
    const parsed = ActiveJobsQuerySchema.safeParse({ instituteName: instituteNameRaw });
    if (!parsed.success) {
      throw new ConflictException(parsed.error.issues[0]?.message ?? "invalid payload");
    }

    const createdByUsername: string = req?.authUser?.username;
    if (!createdByUsername) {
      throw new ConflictException(SharedClientErrorMessage.missingAccessToken);
    }

    const result = await this.recordService.getActiveEvaluationJobs({
      createdByUsername,
      instituteName: parsed.data.instituteName
    });

    return ok(result, "", ServerActiveEvaluationJobsResponseSchema);
  }

  /**
   * Evaluation job polling（单条 MVP）：
   * - 前端使用轮询调用本接口拿进度与最终态
   */
  @Get("/evaluation-jobs/:jobUuid")
  @HttpCode(200)
  async evaluationJobStatus(
    @Param("jobUuid") jobUuid: string,
    @Query("instituteName") instituteName: string
  ) {
    const parsed = ServerEvaluationJobStatusRequestSchema.safeParse({
      jobUuid,
      instituteName
    });
    if (!parsed.success) {
      throw new ConflictException(parsed.error.issues[0]?.message ?? "invalid payload");
    }
    const jobStatus = await this.recordService.getEvaluationJobStatus(parsed.data);
    if (!jobStatus) {
      throw new ConflictException("evaluation job not found");
    }
    return ok(jobStatus, "", ServerEvaluationJobStatusResponseSchema);
  }

  /**
   * Cancel evaluation job（MVP）：
   * - 仅设置 cancel_requested=1
   * - runner 在评估结束前后检查，尽量不再写入结果并把最终态标为 cancelled
   */
  @Post("/evaluation-jobs/:jobUuid")
  @HttpCode(200)
  async evaluationJobCancel(
    @Req() req: any,
    @Param("jobUuid") jobUuid: string,
    @Body(new ZodValidationPipe(ServerEvaluationJobCancelRequestSchema)) input: any
  ) {
    const parsed = ServerEvaluationJobCancelRequestSchema.safeParse({
      ...input,
      jobUuid
    });
    if (!parsed.success) {
      throw new ConflictException(parsed.error.issues[0]?.message ?? "invalid payload");
    }

    const createdByUsername: string = req?.authUser?.username;
    if (!createdByUsername) {
      throw new ConflictException("missing auth user");
    }

    await this.recordService.cancelEvaluationJob({
      jobUuid: parsed.data.jobUuid,
      createdByUsername
    });
    const jobStatus = await this.recordService.getEvaluationJobStatus(parsed.data);
    if (!jobStatus) {
      throw new ConflictException("evaluation job not found");
    }
    return ok(jobStatus, "", ServerEvaluationJobStatusResponseSchema);
  }

  /**
   * Cancel evaluation job（v3 RESTful）：
   * - PATCH：body: { cancelRequested: true }
   * - 支持 Footer cancel-only 直接取消当前 active job
   */
  @Patch("/evaluation-jobs/:jobUuid")
  @HttpCode(200)
  async evaluationJobCancelPatch(
    @Req() req: any,
    @Param("jobUuid") jobUuid: string,
    @Body(new ZodValidationPipe(CancelEvaluationJobPatchBodySchema)) body: { cancelRequested: boolean }
  ) {
    if (!body.cancelRequested) {
      return ok(
        await this.recordService.getEvaluationJobStatus({
          jobUuid,
          instituteName: req?.authUser?.instituteName
        }),
        "",
        ServerEvaluationJobStatusResponseSchema
      );
    }

    const createdByUsername: string = req?.authUser?.username;
    const instituteName: string = req?.authUser?.instituteName;
    if (!createdByUsername || !instituteName) {
      throw new ConflictException("missing auth context");
    }

    await this.recordService.cancelEvaluationJob({ jobUuid, createdByUsername });

    const jobStatus = await this.recordService.getEvaluationJobStatus({ jobUuid, instituteName });
    if (!jobStatus) {
      throw new ConflictException("evaluation job not found");
    }
    return ok(jobStatus, "", ServerEvaluationJobStatusResponseSchema);
  }

  @Post("/delete")
  @HttpCode(200)
  async recordDelete(@Body(new ZodValidationPipe(ServerRecordDeleteRequestSchema)) body: RecordDeleteBody) {
    const uuids = body.map((item) => item.uuid);
    const deleted = await this.recordService.deleteRecords(uuids);
    if (!deleted) {
      throw new ConflictException(SharedClientErrorMessage.deleteFailed);
    }
    return ok(true, "", ServerDeleteSuccessEnvelopeSchema.shape.payload.element);
  }

  @Post("/update")
  @HttpCode(200)
  async recordUpdate(@Body(new ZodValidationPipe(ServerRecordUpdateRequestSchema)) body: RecordUpdateBody) {
    const updated = await this.recordService.updateRecord({
      uuid: body.uuid,
      hospitalName: body.hospitalName,
      doctorName: asString(body.doctorName),
      patientName: asString(body.patientName),
      patientAge: asString(body.patientAge),
      patientGender: body.patientGender,
      sampleId: body.sampleId,
      sampleType: body.sampleType,
      samplingDate: body.samplingDate,
      receptionDate: body.receptionDate,
      testDate: body.testDate,
      testerName: body.testerName,
      reviewerName: body.reviewerName,
      otherInfo: asString(body.otherInfo),
      // Pathology fields: image info is immutable after creation
      imagePath: "",
      imageFilename: "",
      imageMimeType: "",
      maskPath: null,
      overlayPath: null,
      maskMetadata: null,
      evaluationStatus: "pending" as const,
      instituteName: body.instituteName,
      isDeleted: body.isDeleted
    });
    if (!updated) {
      throw new ConflictException(SharedClientErrorMessage.requestFailed);
    }
    return ok(true, "", ServerDeleteSuccessEnvelopeSchema.shape.payload.element);
  }
}

