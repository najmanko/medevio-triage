import type { TriageAnalysis } from "@/domain/triage/triage-analysis-schema";

export interface AnalysisCachePort {
  get(key: string): Promise<TriageAnalysis | null>;
  set(key: string, analysis: TriageAnalysis): Promise<void>;
}