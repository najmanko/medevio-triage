import {
  URGENCY_ORDER,
  type TriageAnalysis,
  type UrgencyBucket,
} from "@/lib/ai/triage-schema";
import type { PatientRequestListItem } from "@/lib/medevio/types";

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

export function listPreviewSummary(item: PatientRequestListItem): string {
  return (
    item.summary?.plain?.trim() ||
    item.title ||
    item.userECRF?.name ||
    "Pacientský požadavek"
  );
}