import type { AnalysisCachePort } from "@/application/ports/analysis-cache.port";
import type { TriageAnalysis } from "@/domain/triage/triage-analysis-schema";

const globalState = globalThis as unknown as {
  __triageAnalysisCache?: Map<string, TriageAnalysis>;
};

export class InMemoryAnalysisCache implements AnalysisCachePort {
  private getMap() {
    if (!globalState.__triageAnalysisCache) {
      globalState.__triageAnalysisCache = new Map();
    }
    return globalState.__triageAnalysisCache;
  }

  async get(key: string) {
    return this.getMap().get(key) ?? null;
  }

  async set(key: string, analysis: TriageAnalysis) {
    this.getMap().set(key, analysis);
  }
}