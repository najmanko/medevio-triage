import { describe, expect, it } from "vitest";
import type { AppConfig } from "@/infrastructure/config/app-config";
import {
  isGatewayAnalyzerAvailable,
  selectAnalyzerBackend,
} from "@/infrastructure/config/analyzer-selection";

const base: AppConfig = {
  medevio: {
    apiRoot: "https://api.medevio.dev/external/v1",
    clinicSlug: "demo",
    isDemo: true,
  },
  aiModel: "google/gemini-2.5-flash",
  isVercel: false,
};

describe("selectAnalyzerBackend", () => {
  it("preferuje OpenAI před gateway", () => {
    expect(
      selectAnalyzerBackend({
        ...base,
        openaiApiKey: "sk-test",
        aiGatewayApiKey: "gw",
      }),
    ).toBe("openai");
  });

  it("použije gateway s AI_GATEWAY_API_KEY", () => {
    expect(
      selectAnalyzerBackend({ ...base, aiGatewayApiKey: "gw" }),
    ).toBe("gateway");
  });

  it("použije gateway na Vercelu bez explicitního klíče", () => {
    expect(selectAnalyzerBackend({ ...base, isVercel: true })).toBe("gateway");
  });

  it("spadne na heuristiku bez LLM konfigurace", () => {
    expect(selectAnalyzerBackend(base)).toBe("heuristic");
  });
});

describe("isGatewayAnalyzerAvailable", () => {
  it("je dostupný na Vercelu", () => {
    expect(isGatewayAnalyzerAvailable({ ...base, isVercel: true })).toBe(true);
  });
});