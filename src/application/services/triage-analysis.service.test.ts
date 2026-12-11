import { describe, expect, it } from "vitest";
import { buildAnalysisCacheKey } from "@/application/services/triage-analysis.service";
import { ANALYSIS_CACHE_REVISION } from "@/infrastructure/analysis/heuristic/analysis-cache-revision";

describe("buildAnalysisCacheKey", () => {
  it("obsahuje revizi šablon pro invalidaci po deployi", () => {
    expect(buildAnalysisCacheKey("req-1", "msg-9")).toBe(
      `${ANALYSIS_CACHE_REVISION}:req-1:msg-9`,
    );
  });
});