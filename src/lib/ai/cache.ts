import type { TriageAnalysis } from "@/lib/ai/triage-schema";
import { demoKvStore } from "@/lib/kv/demo-store";

export function analysisCacheKey(
  requestId: string,
  lastMessageId: string | null,
) {
  return `${requestId}:${lastMessageId ?? "none"}`;
}

export async function getCachedAnalysis(
  key: string,
): Promise<TriageAnalysis | null> {
  return demoKvStore.getCachedAnalysis(key);
}

export async function setCachedAnalysis(
  key: string,
  analysis: TriageAnalysis,
) {
  await demoKvStore.setCachedAnalysis(key, analysis);
}