import { z } from "zod";

const text = z.string().trim().min(1);
const url = z.string().url();
const https = url.startsWith("https://");
const pg = url.regex(/^postgres(?:ql)?:\/\//);
export const settings = {
  web: z.object({
    AUTH_URL: url.optional(),
    JOBPILOT_OWNER_EMAIL: z.string().email().optional(),
    AUTH_SECRET: z.string().min(32).optional(),
  }),
  database: z.object({ DATABASE_URL: pg, DIRECT_URL: pg }),
  ai: z.object({
    AI_PROVIDER: z.literal("openai-compatible").default("openai-compatible"),
    AI_API_KEY: text,
    AI_BASE_URL: https,
    AI_MODEL_ID: text,
    AI_TIMEOUT_MS: z.coerce.number().int().positive().default(30000),
    AI_MAX_RETRIES: z.coerce.number().int().min(0).max(5).default(2),
  }),
  worker: z
    .object({
      WORKER_PORT: z.coerce.number().int().min(1).max(65535).default(3101),
      INNGEST_EVENT_KEY: text.optional(),
      INNGEST_SIGNING_KEY: text.optional(),
    })
    .superRefine((v, c) => {
      if (
        process.env.NODE_ENV === "production" &&
        (!v.INNGEST_EVENT_KEY || !v.INNGEST_SIGNING_KEY)
      )
        c.addIssue({
          code: "custom",
          message: "Production worker requires Inngest keys",
        });
    }),
  google: z.object({
    AUTH_GOOGLE_ID: text,
    AUTH_GOOGLE_SECRET: text,
    GOOGLE_SHEETS_SPREADSHEET_ID: text,
  }),
  storage: z.object({
    S3_ENDPOINT: https,
    S3_REGION: text,
    S3_BUCKET: text,
    S3_ACCESS_KEY_ID: text,
    S3_SECRET_ACCESS_KEY: text,
  }),
};
export const appConfig = {
  name: "JobPilot",
  description: "Job search and application management assistant",
} as const;
