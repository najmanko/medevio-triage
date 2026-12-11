import type { PatientRequestSimulationPort } from "@/application/ports/patient-request-simulation.port";
import { RequestQueueService } from "@/application/services/request-queue.service";
import { TriageAnalysisService } from "@/application/services/triage-analysis.service";
import { SimulatePatientRequestUseCase } from "@/application/use-cases/simulate-patient-request.use-case";
import type { MedevioGateway } from "@/application/ports/medevio-gateway.port";
import { HeuristicTriageAnalyzer } from "@/infrastructure/analysis/heuristic-triage-analyzer";
import { LlmTriageAnalyzer } from "@/infrastructure/analysis/llm-triage-analyzer";
import {
  loadAppConfig,
  type AppConfig,
} from "@/infrastructure/config/app-config";
import { selectAnalyzerBackend } from "@/infrastructure/config/analyzer-selection";
import { DemoMedevioGateway } from "@/infrastructure/medevio/demo/demo-medevio-gateway";
import { LiveMedevioGateway } from "@/infrastructure/medevio/http/live-medevio-gateway";
import { InMemoryAnalysisCache } from "@/infrastructure/persistence/in-memory-analysis-cache";
import { InMemoryDemoRequestStore } from "@/infrastructure/persistence/in-memory-demo-request-store";

export interface Application {
  config: AppConfig;
  medevio: MedevioGateway;
  requestQueue: RequestQueueService;
  triageAnalysis: TriageAnalysisService;
  simulatePatientRequest: SimulatePatientRequestUseCase;
}

function createMedevioGateway(
  config: AppConfig,
  demoStore: InMemoryDemoRequestStore,
): MedevioGateway {
  if (config.medevio.isDemo) {
    return new DemoMedevioGateway(demoStore);
  }
  return new LiveMedevioGateway(config.medevio);
}

function createSimulationPort(
  medevio: MedevioGateway,
): PatientRequestSimulationPort | null {
  if (medevio.mode !== "demo") return null;
  return medevio as DemoMedevioGateway;
}

function createTriageAnalysis(config: AppConfig) {
  const fallback = new HeuristicTriageAnalyzer();
  const backend = selectAnalyzerBackend(config);
  const primary =
    backend === "heuristic"
      ? []
      : [new LlmTriageAnalyzer(backend, config)];

  return new TriageAnalysisService(
    new InMemoryAnalysisCache(),
    primary,
    fallback,
  );
}

export function createApplication(config: AppConfig = loadAppConfig()): Application {
  const demoStore = new InMemoryDemoRequestStore();
  const medevio = createMedevioGateway(config, demoStore);
  const triageAnalysis = createTriageAnalysis(config);
  return {
    config,
    medevio,
    requestQueue: new RequestQueueService(medevio),
    triageAnalysis,
    simulatePatientRequest: new SimulatePatientRequestUseCase(
      medevio,
      createSimulationPort(medevio),
      triageAnalysis,
    ),
  };
}

const globalState = globalThis as unknown as {
  __triageApplication?: Application;
};

export function getApplication(): Application {
  if (!globalState.__triageApplication) {
    globalState.__triageApplication = createApplication();
  }
  return globalState.__triageApplication;
}

/** Test-only reset for isolated unit tests. */
export function resetApplicationForTests() {
  delete globalState.__triageApplication;
}