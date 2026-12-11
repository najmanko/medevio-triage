import type { TriageAnalysis } from "@/lib/ai/triage-schema";

type CacheEntry = { analysis: TriageAnalysis; cachedAt: number };

const globalCache = globalThis as unknown as {
  __triageAnalysisCache?: Map<string, CacheEntry>;
};

function getCache() {
  if (!globalCache.__triageAnalysisCache) {
    globalCache.__triageAnalysisCache = new Map();
  }
  return globalCache.__triageAnalysisCache;
}

export function analysisCacheKey(requestId: string, lastMessageId: string | null) {
  return `${requestId}:${lastMessageId ?? "none"}`;
}

export function getCachedAnalysis(key: string): TriageAnalysis | null {
  const entry = getCache().get(key);
  return entry?.analysis ?? null;
}

export function setCachedAnalysis(key: string, analysis: TriageAnalysis) {
  getCache().set(key, { analysis, cachedAt: Date.now() });
}