import type { AnalysisCachePort } from "@/application/ports/analysis-cache.port";
import type {
  AnalysisSourceId,
  TriageAnalysisInput,
  TriageAnalyzerPort,
} from "@/application/ports/triage-analyzer.port";
import type { TriageAnalysis } from "@/domain/triage/triage-analysis-schema";

export function buildAnalysisCacheKey(
  requestId: string,
  lastMessageId: string | null,
) {
  return `${requestId}:${lastMessageId ?? "none"}`;
}

export class TriageAnalysisService {
  constructor(
    private readonly cache: AnalysisCachePort,
    private readonly analyzers: TriageAnalyzerPort[],
    private readonly fallbackAnalyzer: TriageAnalyzerPort,
  ) {}

  async analyze(input: TriageAnalysisInput): Promise<{
    analysis: TriageAnalysis;
    source: AnalysisSourceId | "cache";
  }> {
    const lastMessageId =
      input.messages.length > 0
        ? input.messages[input.messages.length - 1]!.id
        : null;
    const cacheKey = buildAnalysisCacheKey(input.request.id, lastMessageId);

    const cached = await this.cache.get(cacheKey);
    if (cached) {
      return { analysis: cached, source: "cache" };
    }

    for (const analyzer of this.analyzers) {
      if (!analyzer.isAvailable()) continue;
      try {
        const analysis = await analyzer.analyze(input);
        await this.cache.set(cacheKey, analysis);
        return { analysis, source: analyzer.id };
      } catch {
        continue;
      }
    }

    const analysis = await this.fallbackAnalyzer.analyze(input);
    await this.cache.set(cacheKey, analysis);
    return { analysis, source: this.fallbackAnalyzer.id };
  }
}