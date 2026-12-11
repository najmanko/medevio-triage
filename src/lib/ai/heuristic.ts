import type { TriageAnalysis, UrgencyBucket } from "@/lib/ai/triage-schema";
import type {
  PatientRequestDetail,
  PatientRequestListItem,
} from "@/lib/medevio/types";
import { listPreviewSummary } from "@/lib/triage/sort";

const URGENT_PATTERNS =
  /bolest\s+na\s+hrudi|bolest\s+hrudi|dušnost|dechov(a|é)\s+nedostatečnost|mdl(í|ení)|bezvědom|krvácen|silná\s+bolest\s+hlavy|poranění|úraz\s+hlavy|sebevraž|suicid/i;

const TODAY_PATTERNS =
  /horečk|teplota\s*(39|4\d)|dítě|dite|zvracen|průjem|akutn|zhoršen|vyrážk|vyrask|foto|fotografi/i;

function collectText(request: PatientRequestDetail, messages: { text: string }[]) {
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

export function quickListUrgency(
  item: PatientRequestListItem,
): Pick<TriageAnalysis, "urgency" | "oneLineSummary"> {
  const pseudoDetail = {
    ...item,
    questionnaire: null,
    messages: undefined,
  } as PatientRequestDetail;
  const analysis = heuristicTriageAnalysis(pseudoDetail, []);
  return {
    urgency: analysis.urgency,
    oneLineSummary: listPreviewSummary(item),
  };
}

export function heuristicTriageAnalysis(
  request: PatientRequestDetail,
  messages: { text: string }[],
): TriageAnalysis {
  const blob = collectText(request, messages);
  const lower = blob.toLowerCase();

  let urgency: UrgencyBucket = "routine";
  const redFlags: string[] = [];

  if (URGENT_PATTERNS.test(lower)) {
    urgency = "urgent";
    if (/hrudi|hrud/.test(lower)) {
      redFlags.push("Bolest na hrudi");
    }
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

  const missingInformation: string[] = [];
  if (/foto|příloh|přiložil/.test(lower) && !/vidím|náhled/.test(lower)) {
    missingInformation.push("Upřesnit, zda je fotografie dostatečně čitelná");
  }
  if (/recept|metformin|euthyrox/i.test(lower)) {
    missingInformation.push(
      "Ověřit aktuální dávkování a datum poslední kontroly",
    );
  }

  const categoryLabel = request.userECRF?.name ?? "Obecný požadavek";

  const suggestedReplyCs = buildReply(request, urgency, redFlags);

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

function buildReply(
  request: PatientRequestDetail,
  urgency: UrgencyBucket,
  redFlags: string[],
): string {
  const name = request.patient.name;

  if (urgency === "urgent" && redFlags.some((f) => /hrudi|dušnost/i.test(f))) {
    return `Dobrý den, pane/paní ${request.patient.surname}, děkujeme za zprávu. Při bolesti na hrudi a dušnosti nečekejte na chat – pokud příznaky přetrvávají, volejte 155 nebo jděte na nejbližší pohotovost. Současně vás co nejdříve kontaktuje lékař naší ordinace. Tým kliniky`;
  }

  if (/recept/i.test(request.title + request.userECRF.name)) {
    return `Dobrý den, ${name}, děkujeme za žádost o recept. Ověříme dokumentaci a e-recept vám zašleme v aplikaci, jakmile bude vystaven. Mějte prosím připravené aktuální dávkování. S pozdravem, tým kliniky`;
  }

  if (/neschopen/i.test(request.title)) {
    return `Dobrý den, ${name}, žádost o pracovní neschopnost předáme ošetřujícímu lékaři. Pokud budeme potřebovat doplnit údaje, ozveme se v chatu. S pozdravem, tým kliniky`;
  }

  return `Dobrý den, ${name}, děkujeme za zprávu. Váš požadavek evidujeme a odpovíme co nejdříve v rámci ordinačních hodin. S pozdravem, tým kliniky`;
}