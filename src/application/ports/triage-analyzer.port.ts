import type { TriageAnalysis } from "@/domain/triage/triage-analysis-schema";
import type {
  MedevioTag,
  PatientRequestDetail,
  PatientRequestMessage,
} from "@/domain/models/patient-request";

export type AnalysisSourceId =
  | "cache"
  | "heuristic"
  | "openai"
  | "anthropic"
  | "gateway";

export interface TriageAnalysisInput {
  request: PatientRequestDetail;
  messages: PatientRequestMessage[];
  tags: MedevioTag[];
}

export interface TriageAnalyzerPort {
  readonly id: AnalysisSourceId;
  isAvailable(): boolean;
  analyze(input: TriageAnalysisInput): Promise<TriageAnalysis>;
}