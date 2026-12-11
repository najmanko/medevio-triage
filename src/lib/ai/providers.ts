import { createAnthropic } from "@ai-sdk/anthropic";
import { createOpenAI } from "@ai-sdk/openai";
import type { LanguageModel } from "ai";
import { createWorkersAI } from "workers-ai-provider";
import { readEnvString, tryGetCloudflareEnv } from "@/lib/cloudflare/env";
import { getAiModelId } from "@/lib/config";

export type LlmProviderKind = "openai" | "anthropic" | "workers-ai" | "none";

export type ResolvedLlm = {
  model: LanguageModel;
  provider: LlmProviderKind;
};

export function resolveLanguageModel(): ResolvedLlm | null {
  const openaiKey = readEnvString("OPENAI_API_KEY");
  if (openaiKey) {
    const openai = createOpenAI({ apiKey: openaiKey });
    const modelName =
      readEnvString("AI_MODEL")?.replace(/^openai\//, "") ?? "gpt-4o-mini";
    return { model: openai(modelName), provider: "openai" };
  }

  const anthropicKey = readEnvString("ANTHROPIC_API_KEY");
  if (anthropicKey) {
    const anthropic = createAnthropic({ apiKey: anthropicKey });
    const modelName =
      readEnvString("AI_MODEL")?.replace(/^anthropic\//, "") ??
      "claude-sonnet-4-20250514";
    return { model: anthropic(modelName), provider: "anthropic" };
  }

  const aiBinding = tryGetCloudflareEnv()?.AI;
  if (aiBinding) {
    const workersai = createWorkersAI({ binding: aiBinding });
    return {
      model: workersai(getAiModelId()),
      provider: "workers-ai",
    };
  }

  return null;
}