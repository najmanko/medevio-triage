import type { UrgencyBucket } from "@/domain/triage/triage-analysis-schema";
import type { PatientRequestDetail } from "@/domain/models/patient-request";

export interface ReplyContext {
  request: PatientRequestDetail;
  textBlob: string;
  lowerBlob: string;
  urgency: UrgencyBucket;
  redFlags: string[];
  isChildCase: boolean;
}

export function buildReplyContext(
  request: PatientRequestDetail,
  messages: { text: string }[],
  urgency: UrgencyBucket,
  redFlags: string[],
  collectText: (
    request: PatientRequestDetail,
    messages: { text: string }[],
  ) => string,
): ReplyContext {
  const textBlob = collectText(request, messages);
  const lowerBlob = textBlob.toLowerCase();
  const isChildCase =
    /\b(dítě|dite|syn|dcera|batole|kojenec)\b/i.test(lowerBlob) ||
    /\b\d{1,2}\s*let\b/.test(lowerBlob) ||
    /\broční(k|ku)\b/i.test(lowerBlob);

  return {
    request,
    textBlob,
    lowerBlob,
    urgency,
    redFlags,
    isChildCase,
  };
}

export function parentSalutation(request: PatientRequestDetail): string {
  return `Dobrý den, paní/pane ${request.patient.surname},`;
}

export function patientSalutation(request: PatientRequestDetail): string {
  return `Dobrý den, ${request.patient.name},`;
}

export function openingSalutation(ctx: ReplyContext): string {
  return ctx.isChildCase
    ? parentSalutation(ctx.request)
    : patientSalutation(ctx.request);
}