import { describe, expect, it } from "vitest";
import { TriageAnalysisService } from "@/application/services/triage-analysis.service";
import {
  DemoSimulationNotAvailableError,
  SimulatePatientRequestUseCase,
} from "@/application/use-cases/simulate-patient-request.use-case";
import { HeuristicTriageAnalyzer } from "@/infrastructure/analysis/heuristic-triage-analyzer";
import { DemoMedevioGateway } from "@/infrastructure/medevio/demo/demo-medevio-gateway";
import { InMemoryAnalysisCache } from "@/infrastructure/persistence/in-memory-analysis-cache";
import { InMemoryDemoRequestStore } from "@/infrastructure/persistence/in-memory-demo-request-store";
import { LiveMedevioGateway } from "@/infrastructure/medevio/http/live-medevio-gateway";

describe("SimulatePatientRequestUseCase", () => {
  it("vytvoří požadavek, analýzu a položku fronty", async () => {
    const store = new InMemoryDemoRequestStore();
    const gateway = new DemoMedevioGateway(store);
    const triage = new TriageAnalysisService(
      new InMemoryAnalysisCache(),
      [],
      new HeuristicTriageAnalyzer(),
    );
    const useCase = new SimulatePatientRequestUseCase(
      gateway,
      gateway,
      triage,
    );

    const result = await useCase.execute({
      patientFirstName: "Marie",
      patientSurname: "Svobodová",
      isChild: true,
      ageYears: 5,
      requestType: "acute",
      message:
        "Dobrý den, máme horečku u pětiletého syna 39 °C. Máme jet na pohotovost?",
    });

    expect(result.request.id).toBeTruthy();
    expect(result.analysis.suggestedReplyCs).toContain("paní Svobodová");
    expect(result.analysisSource).toBe("heuristic");
    expect(result.messages).toHaveLength(1);
  });

  it("selže mimo demo režim", async () => {
    const live = new LiveMedevioGateway({
      apiKey: "test-key",
      apiRoot: "https://api.medevio.dev/external/v1",
      clinicSlug: "x",
      isDemo: false,
    });
    const triage = new TriageAnalysisService(
      new InMemoryAnalysisCache(),
      [],
      new HeuristicTriageAnalyzer(),
    );
    const useCase = new SimulatePatientRequestUseCase(live, null, triage);
    await expect(
      useCase.execute({
        patientFirstName: "Jan",
        patientSurname: "Novák",
        isChild: false,
        requestType: "general",
        message: "Testovací zpráva dostatečně dlouhá.",
      }),
    ).rejects.toBeInstanceOf(DemoSimulationNotAvailableError);
  });
});