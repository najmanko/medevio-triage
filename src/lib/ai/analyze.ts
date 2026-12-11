import { createGateway } from "@ai-sdk/gateway";
import { generateObject } from "ai";
import {
  analysisCacheKey,
  getCachedAnalysis,
  setCachedAnalysis,
} from "@/lib/ai/cache";
import { heuristicTriageAnalysis } from "@/lib/ai/heuristic";
import {
  triageAnalysisSchema,
  type TriageAnalysis,
} from "@/lib/ai/triage-schema";
import { getAiModel, hasAiGateway } from "@/lib/config";
import type {
  MedevioTag,
  PatientRequestDetail,
  PatientRequestMessage,
} from "@/lib/medevio/types";

export type AnalysisSource = "ai" | "heuristic" | "cache";

export async function analyzePatientRequest(params: {
  request: PatientRequestDetail;
  messages: PatientRequestMessage[];
  tags: MedevioTag[];
}): Promise<{ analysis: TriageAnalysis; source: AnalysisSource }> {
  const lastMessageId =
    params.messages.length > 0
      ? params.messages[params.messages.length - 1]!.id
      : null;
  const cacheKey = analysisCacheKey(params.request.id, lastMessageId);
  const cached = getCachedAnalysis(cacheKey);
  if (cached) {
    return { analysis: cached, source: "cache" };
  }

  if (!hasAiGateway()) {
    const analysis = heuristicTriageAnalysis(params.request, params.messages);
    setCachedAnalysis(cacheKey, analysis);
    return { analysis, source: "heuristic" };
  }

  try {
    const gateway = createGateway();
    const tagList = params.tags.map((t) => t.name).join(", ") || "žádné";

    const context = {
      title: params.request.title,
      type: params.request.userECRF?.name,
      patient: `${params.request.patient.name} ${params.request.patient.surname}`,
      questionnaire: params.request.questionnaire,
      patientNote: params.request.patientNote,
      messages: params.messages.map((m) => ({
        from: m.senderType,
        text: m.text,
        at: m.createdAt,
      })),
      existingTags: params.request.tags.map((t) => t.name),
      clinicTagsAvailable: tagList,
    };

    const { object } = await generateObject({
      model: gateway(getAiModel()),
      schema: triageAnalysisSchema,
      system: `Jsi asistent pro českou ordinaci používající Medevio. Pomáháš sestře/lékaři třídit pacientské požadavky.
Pravidla:
- Neposkytuj diagnózu ani konkrétní léčbu; buď konzervativní.
- Red flags (bolest na hrudi, dušnost, mdlení, silné krvácení, suicidalita) → urgency "urgent".
- Dětská horečka, akutní zhoršení → spíše "today".
- Recepty, očkování, administrativa → "routine" pokud není akutní obraz.
- suggestedReplyCs musí být v češtině, empatická, vhodná pro odeslání pacientovi po úpravě lékařem.
- Nikdy neurčuj, že zpráva byla odeslána; je to jen návrh.`,
      prompt: `Analyzuj tento požadavek:\n${JSON.stringify(context, null, 2)}`,
    });

    setCachedAnalysis(cacheKey, object);
    return { analysis: object, source: "ai" };
  } catch {
    const analysis = heuristicTriageAnalysis(params.request, params.messages);
    setCachedAnalysis(cacheKey, analysis);
    return { analysis, source: "heuristic" };
  }
}