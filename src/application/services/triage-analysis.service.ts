import type { AnalysisCachePort } from "@/application/ports/analysis-cache.port";
import type {
  AnalysisSourceId,
  TriageAnalysisInput,
  TriageAnalyzerPort,
} from "@/application/ports/triage-analyzer.port";
import type { TriageAnalysis } from "@/domain/triage/triage-analysis-schema";
import { ANALYSIS_CACHE_REVISION } from "@/infrastructure/analysis/heuristic/analysis-cache-revision";

export function buildAnalysisCacheKey(
  requestId: string,
  lastMessageId: string | null,
) {
  return `${ANALYSIS_CACHE_REVISION}:${requestId}:${lastMessageId ?? "none"}`;
}

function logAnalyzerFailure(analyzerId: string, error: unknown) {
  const message =
    error instanceof Error ? error.message : "Analýza selhala bez detailu";
  console.error(`[triage] analyzer "${analyzerId}" failed: ${message}`);
}

export class TriageAnalysisService {
  constructor(
    private readonly cache: AnalysisCachePort,
    private readonly analyzers: TriageAnalyzerPort[],
    private readonly fallbackAnalyzer: TriageAnalyzerPort,
  ) {}

  async analyze(input: TriageAnalysisInput): Promise<{
    analysis: TriageAnalysis;
    source: AnalysisSourceId;
    fromCache: boolean;
  }> {
    const lastMessageId =
      input.messages.length > 0
        ? input.messages[input.messages.length - 1]!.id
        : null;
    const cacheKey = buildAnalysisCacheKey(input.request.id, lastMessageId);

    const cached = await this.cache.get(cacheKey);
    if (cached) {
      return {
        analysis: cached.analysis,
        source: cached.source,
        fromCache: true,
      };
    }

    for (const analyzer of this.analyzers) {
      if (!analyzer.isAvailable()) continue;
      try {
        const analysis = await analyzer.analyze(input);
        await this.cache.set(cacheKey, { analysis, source: analyzer.id });
        return { analysis, source: analyzer.id, fromCache: false };
      } catch (error) {
        logAnalyzerFailure(analyzer.id, error);
      }
    }

    const analysis = await this.fallbackAnalyzer.analyze(input);
    await this.cache.set(cacheKey, {
      analysis,
      source: this.fallbackAnalyzer.id,
    });
    return {
      analysis,
      source: this.fallbackAnalyzer.id,
      fromCache: false,
    };
  }
}