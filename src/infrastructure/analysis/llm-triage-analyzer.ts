import { createAnthropic } from "@ai-sdk/anthropic";
import { createGateway } from "@ai-sdk/gateway";
import { createOpenAI } from "@ai-sdk/openai";
import { generateObject } from "ai";
import type {
  AnalysisSourceId,
  TriageAnalysisInput,
  TriageAnalyzerPort,
} from "@/application/ports/triage-analyzer.port";
import { triageAnalysisSchema } from "@/domain/triage/triage-analysis-schema";
import type { AppConfig } from "@/infrastructure/config/app-config";
import {
  type AnalyzerBackend,
  isGatewayAnalyzerAvailable,
} from "@/infrastructure/config/analyzer-selection";
import { GATEWAY_ANALYZE_TIMEOUT_MS } from "@/infrastructure/config/gateway-analyzer-config";

const SYSTEM_PROMPT = `Jsi asistent pro českou ordinaci používající Medevio. Pomáháš sestře/lékaři třídit pacientské požadavky.
Pravidla:
- Neposkytuj diagnózu ani konkrétní dávkování léků v mg; obecná bezpečná domácí péče a varovné příznaky jsou v pořádku.
- Red flags (bolest na hrudi, dušnost, mdlení, silné krvácení, suicidalita) → urgency "urgent".
- Dětská horečka, akutní zhoršení → spíše "today".
- Recepty, očkování, administrativa → "routine" pokud není akutní obraz.
- suggestedReplyCs musí být v češtině, konkrétní a akční: domácí péče, kdy volat 155, doplňující otázky, další krok ordinace. Nikdy jen holé potvrzení přijetí zprávy.
- U dětských případů piš rodiči (ne oslovuj dítě).
- Nikdy neurčuj, že zpráva byla odeslána; je to jen návrh pro personál.`;

export class LlmTriageAnalyzer implements TriageAnalyzerPort {
  readonly id: AnalysisSourceId;

  constructor(
    private readonly backend: Exclude<AnalyzerBackend, "heuristic">,
    private readonly config: AppConfig,
  ) {
    this.id = backend === "gateway" ? "gateway" : backend;
  }

  isAvailable() {
    switch (this.backend) {
      case "openai":
        return Boolean(this.config.openaiApiKey);
      case "anthropic":
        return Boolean(this.config.anthropicApiKey);
      case "gateway":
        return isGatewayAnalyzerAvailable(this.config);
      default:
        return false;
    }
  }

  private resolveModel() {
    switch (this.backend) {
      case "openai": {
        const openai = createOpenAI({ apiKey: this.config.openaiApiKey! });
        const modelName =
          this.config.aiModel.replace(/^openai\//, "") || "gpt-4o-mini";
        return openai(modelName);
      }
      case "anthropic": {
        const anthropic = createAnthropic({
          apiKey: this.config.anthropicApiKey!,
        });
        const modelName =
          this.config.aiModel.replace(/^anthropic\//, "") ||
          "claude-sonnet-4-20250514";
        return anthropic(modelName);
      }
      case "gateway": {
        const gateway = createGateway();
        return gateway(this.config.aiModel);
      }
    }
  }

  async analyze(input: TriageAnalysisInput) {
    const tagList = input.tags.map((t) => t.name).join(", ") || "žádné";
    const context = {
      title: input.request.title,
      type: input.request.userECRF?.name,
      patient: `${input.request.patient.name} ${input.request.patient.surname}`,
      questionnaire: input.request.questionnaire,
      patientNote: input.request.patientNote,
      messages: input.messages.map((m) => ({
        from: m.senderType,
        text: m.text,
        at: m.createdAt,
      })),
      existingTags: input.request.tags.map((t) => t.name),
      clinicTagsAvailable: tagList,
    };

    const abortSignal =
      this.backend === "gateway"
        ? AbortSignal.timeout(GATEWAY_ANALYZE_TIMEOUT_MS)
        : undefined;

    const { object } = await generateObject({
      model: this.resolveModel(),
      schema: triageAnalysisSchema,
      system: SYSTEM_PROMPT,
      prompt: `Analyzuj tento požadavek:\n${JSON.stringify(context, null, 2)}`,
      abortSignal,
    });

    return object;
  }
}