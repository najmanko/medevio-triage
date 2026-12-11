import { describe, expect, it } from "vitest";
import type { AppConfig } from "@/infrastructure/config/app-config";
import { selectAnalyzerBackend } from "@/infrastructure/config/analyzer-selection";

const base: AppConfig = {
  medevio: {
    apiRoot: "https://api.medevio.dev/external/v1",
    clinicSlug: "demo",
    isDemo: true,
  },
  aiModel: "google/gemini-2.5-flash",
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

  it("použije gateway bez vendor klíčů", () => {
    expect(
      selectAnalyzerBackend({ ...base, aiGatewayApiKey: "gw" }),
    ).toBe("gateway");
  });

  it("spadne na heuristiku bez LLM konfigurace", () => {
    expect(selectAnalyzerBackend(base)).toBe("heuristic");
  });
});