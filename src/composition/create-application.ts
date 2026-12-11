import { RequestQueueService } from "@/application/services/request-queue.service";
import { TriageAnalysisService } from "@/application/services/triage-analysis.service";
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
}

function createMedevioGateway(config: AppConfig): MedevioGateway {
  if (config.medevio.isDemo) {
    return new DemoMedevioGateway(new InMemoryDemoRequestStore());
  }
  return new LiveMedevioGateway(config.medevio);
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
  const medevio = createMedevioGateway(config);
  return {
    config,
    medevio,
    requestQueue: new RequestQueueService(medevio),
    triageAnalysis: createTriageAnalysis(config),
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