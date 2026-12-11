import { generateObject } from "ai";
import {
  analysisCacheKey,
  getCachedAnalysis,
  setCachedAnalysis,
} from "@/lib/ai/cache";
import { heuristicTriageAnalysis } from "@/lib/ai/heuristic";
import { resolveLanguageModel } from "@/lib/ai/providers";
import {
  triageAnalysisSchema,
  type TriageAnalysis,
} from "@/lib/ai/triage-schema";
import type {
  MedevioTag,
  PatientRequestDetail,
  PatientRequestMessage,
} from "@/lib/medevio/types";

export type AnalysisSource =
  | "ai"
  | "heuristic"
  | "cache"
  | "openai"
  | "anthropic"
  | "workers-ai";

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
  const cached = await getCachedAnalysis(cacheKey);
  if (cached) {
    return { analysis: cached, source: "cache" };
  }

  const resolved = resolveLanguageModel();
  if (!resolved) {
    const analysis = heuristicTriageAnalysis(params.request, params.messages);
    await setCachedAnalysis(cacheKey, analysis);
    return { analysis, source: "heuristic" };
  }

  try {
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
      model: resolved.model,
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

    await setCachedAnalysis(cacheKey, object);
    const source: AnalysisSource =
      resolved.provider === "workers-ai"
        ? "workers-ai"
        : resolved.provider === "openai"
          ? "openai"
          : resolved.provider === "anthropic"
            ? "anthropic"
            : "ai";
    return { analysis: object, source };
  } catch {
    const analysis = heuristicTriageAnalysis(params.request, params.messages);
    await setCachedAnalysis(cacheKey, analysis);
    return { analysis, source: "heuristic" };
  }
}