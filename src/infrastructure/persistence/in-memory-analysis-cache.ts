import type {
  AnalysisCacheEntry,
  AnalysisCachePort,
} from "@/application/ports/analysis-cache.port";

const globalState = globalThis as unknown as {
  __triageAnalysisCache?: Map<string, AnalysisCacheEntry>;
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

  async set(key: string, entry: AnalysisCacheEntry) {
    this.getMap().set(key, entry);
  }
}