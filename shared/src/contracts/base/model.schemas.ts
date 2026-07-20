import { z } from "zod";

export const BaseModelConfigSchema = z.object({
  modelVersion: z.string().regex(/^(LNM|PATH)-\d+\.\d+$/).default("PATH-1.0"),
  resultPositiveThreshold: z.number().optional()
});

export type BaseModelConfig = z.infer<typeof BaseModelConfigSchema>;
