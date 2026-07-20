// === 泛病理 Worker 协议（Pathology Worker Protocol） ===

/** 发给 Python worker 的推理请求 */
export interface PathologyPredictRequest {
  id: string;
  cmd: "predict";
  imagePath: string;
  outputDir: string;
  params?: Record<string, unknown>;
}

/** Python worker 返回的推理响应 */
export interface PathologyPredictResponse {
  id: string;
  ok: boolean;
  error?: string;
  maskPath?: string;
  overlayPath?: string;
  metadata?: Record<string, unknown>;
}

/** Worker 就绪消息 */
export interface PathologyWorkerReadyMessage {
  type: "ready";
  ok: boolean;
  error?: string;
}
