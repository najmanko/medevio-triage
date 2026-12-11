import {
  URGENCY_ORDER,
  type TriageAnalysis,
  type UrgencyBucket,
} from "@/domain/triage/triage-analysis-schema";
import type { PatientRequestListItem } from "@/domain/models/patient-request";
import { listPreviewSummary } from "@/infrastructure/analysis/heuristic-triage-analyzer";

export type RequestWithUrgency = PatientRequestListItem & {
  triage: Pick<TriageAnalysis, "urgency" | "oneLineSummary">;
};

export function sortRequestsByUrgency(
  items: RequestWithUrgency[],
): RequestWithUrgency[] {
  return [...items].sort(compareRequestsByUrgency);
}

export function compareRequestsByUrgency(
  a: RequestWithUrgency,
  b: RequestWithUrgency,
): number {
  const ua = URGENCY_ORDER[a.triage.urgency as UrgencyBucket];
  const ub = URGENCY_ORDER[b.triage.urgency as UrgencyBucket];
  if (ua !== ub) return ua - ub;

  if (a.hasUnreadMessage !== b.hasUnreadMessage) {
    return a.hasUnreadMessage ? -1 : 1;
  }

  return new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();
}

export { listPreviewSummary };