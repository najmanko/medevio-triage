import type { AnalysisSourceId } from "@/application/ports/triage-analyzer.port";
import type { TriageAnalysis } from "@/domain/triage/triage-analysis-schema";

export type PersistedAnalysisSource = Exclude<AnalysisSourceId, "cache">;

export interface AnalysisCacheEntry {
  analysis: TriageAnalysis;
  source: PersistedAnalysisSource;
}

export interface AnalysisCachePort {
  get(key: string): Promise<AnalysisCacheEntry | null>;
  set(key: string, entry: AnalysisCacheEntry): Promise<void>;
}