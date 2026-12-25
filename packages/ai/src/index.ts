import OpenAI from "openai";
import { zodResponseFormat } from "openai/helpers/zod";
import { z } from "zod";
import { settings } from "@jobpilot/config";
export interface Prompt {
  id: string;
  version: number;
  instructions: string;
}
export const prompts: Readonly<Record<string, Prompt>> = Object.freeze({});
export interface StructuredRequest<T> {
  prompt: Prompt;
  input: string;
  schema: z.ZodType<T>;
}
export interface Usage {
  input: number;
  output: number;
}
export interface UsageTracker {
  record(usage: Usage): void;
}
export interface StructuredResponse<T> {
  data: T;
  usage: Usage | null;
}
export interface AIProvider {
  generate<T>(request: StructuredRequest<T>): Promise<StructuredResponse<T>>;
}
export class AIRequestError extends Error {}
export function createProvider(tracker?: UsageTracker): AIProvider {
  const env = settings.ai.parse(process.env);
  const client = new OpenAI({
    apiKey: env.AI_API_KEY,
    baseURL: env.AI_BASE_URL,
    timeout: env.AI_TIMEOUT_MS,
    maxRetries: env.AI_MAX_RETRIES,
  });
  return {
    async generate<T>({ prompt, input, schema }: StructuredRequest<T>) {
      try {
        const r = await client.chat.completions.create({
          model: env.AI_MODEL_ID,
          messages: [
            { role: "system", content: prompt.instructions },
            { role: "user", content: input },
          ],
          response_format: zodResponseFormat(schema, "result"),
        });
        const usage = r.usage
          ? { input: r.usage.prompt_tokens, output: r.usage.completion_tokens }
          : null;
        if (usage) tracker?.record(usage);
        const choice = r.choices[0];
        if (
          choice?.finish_reason !== "stop" ||
          !choice.message.content ||
          choice.message.refusal
        )
          throw new AIRequestError("No complete structured result");
        return {
          data: schema.parse(JSON.parse(choice.message.content)),
          usage,
        };
      } catch (error) {
        if (error instanceof AIRequestError) throw error;
        throw new AIRequestError("Structured generation failed", {
          cause: error,
        });
      }
    },
  };
}
