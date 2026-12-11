import type {
  TriageAnalysisInput,
  TriageAnalyzerPort,
} from "@/application/ports/triage-analyzer.port";
import type {
  TriageAnalysis,
  UrgencyBucket,
} from "@/domain/triage/triage-analysis-schema";
import type {
  PatientRequestDetail,
  PatientRequestListItem,
} from "@/domain/models/patient-request";
import { buildMissingInformation } from "@/infrastructure/analysis/heuristic/missing-information";
import { buildReplyContext } from "@/infrastructure/analysis/heuristic/reply-context";
import { renderSuggestedReply } from "@/infrastructure/analysis/heuristic/reply-registry";

const URGENT_PATTERNS =
  /bolest\s+na\s+hrudi|bolest\s+hrudi|dušnost|dechov(a|é)\s+nedostatečnost|mdl(í|ení)|bezvědom|krvácen|silná\s+bolest\s+hlavy|poranění|úraz\s+hlavy|sebevraž|suicid/i;

const TODAY_PATTERNS =
  /horečk|teplota\s*(39|4\d)|dítě|dite|zvracen|průjem|akutn|zhoršen|vyrážk|vyrask|foto|fotografi/i;

export function listPreviewSummary(item: PatientRequestListItem): string {
  return (
    item.summary?.plain?.trim() ||
    item.title ||
    item.userECRF?.name ||
    "Pacientský požadavek"
  );
}

export function collectAnalysisText(
  request: PatientRequestDetail,
  messages: { text: string }[],
) {
  const parts = [
    request.title,
    request.summary?.plain ?? "",
    request.patientNote ?? "",
    request.userNote ?? "",
    ...(request.questionnaire?.map((q) =>
      typeof q.value === "string"
        ? `${q.label}: ${q.value}`
        : `${q.label}: ${q.value.label ?? q.value.value}`,
    ) ?? []),
    ...messages.map((m) => m.text),
  ];
  return parts.join("\n");
}

export function buildHeuristicAnalysis(
  request: PatientRequestDetail,
  messages: { text: string }[],
): TriageAnalysis {
  const blob = collectAnalysisText(request, messages);
  const lower = blob.toLowerCase();

  let urgency: UrgencyBucket = "routine";
  const redFlags: string[] = [];

  if (URGENT_PATTERNS.test(lower)) {
    urgency = "urgent";
    if (/hrudi|hrud/.test(lower)) redFlags.push("Bolest na hrudi");
    if (/dušnost|dech/.test(lower)) {
      redFlags.push("Dušnost / dechové potíže");
    }
  } else if (TODAY_PATTERNS.test(lower) || request.hasUnreadMessage) {
    urgency = "today";
    if (/horečk|teplota/.test(lower)) {
      redFlags.push("Horečka – ověřit průběh a varovné příznaky");
    }
  }

  if (request.priority === 1) urgency = "urgent";

  const missingInformation = buildMissingInformation(lower, request);
  const categoryLabel = request.userECRF?.name ?? "Obecný požadavek";
  const replyContext = buildReplyContext(
    request,
    messages,
    urgency,
    redFlags,
    collectAnalysisText,
  );
  const suggestedReplyCs = renderSuggestedReply(replyContext);

  return {
    urgency,
    oneLineSummary:
      request.summary?.plain?.slice(0, 200) ||
      request.title.slice(0, 200) ||
      "Požadavek pacienta ke zpracování",
    categoryLabel,
    suggestedTagNames: request.tags.map((t) => t.name).slice(0, 3),
    redFlags,
    missingInformation,
    suggestedReplyCs,
    reasoningNote:
      urgency === "urgent"
        ? "Detekována klíčová slova vyžadující rychlou reakci personálu."
        : urgency === "today"
          ? "Akutnější příznaky nebo nepřečtená zpráva – doporučeno vyřídit dnes."
          : "Standardní požadavek bez okamžitých varovných příznaků.",
  };
}

export class HeuristicTriageAnalyzer implements TriageAnalyzerPort {
  readonly id = "heuristic" as const;

  isAvailable() {
    return true;
  }

  async analyze(input: TriageAnalysisInput) {
    return buildHeuristicAnalysis(input.request, input.messages);
  }
}

export function quickListUrgency(item: PatientRequestListItem) {
  const pseudoDetail = {
    ...item,
    questionnaire: null,
    messages: undefined,
  } as PatientRequestDetail;
  const analysis = buildHeuristicAnalysis(pseudoDetail, []);
  return {
    urgency: analysis.urgency,
    oneLineSummary: listPreviewSummary(item),
  };
}