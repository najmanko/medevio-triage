import type { AppConfig } from "@/infrastructure/config/app-config";

export type AnalyzerBackend = "openai" | "anthropic" | "gateway" | "heuristic";

export function selectAnalyzerBackend(config: AppConfig): AnalyzerBackend {
  if (config.openaiApiKey) return "openai";
  if (config.anthropicApiKey) return "anthropic";
  if (config.aiGatewayApiKey || config.isVercel) return "gateway";
  return "heuristic";
}

export function isGatewayAnalyzerAvailable(config: AppConfig): boolean {
  return Boolean(config.aiGatewayApiKey || config.isVercel);
}