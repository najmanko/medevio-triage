import type { MedevioGateway } from "@/application/ports/medevio-gateway.port";
import type { TriageAnalysis } from "@/domain/triage/triage-analysis-schema";
import type { PatientRequestListItem } from "@/domain/models/patient-request";
import { quickListUrgency } from "@/infrastructure/analysis/heuristic-triage-analyzer";
import {
  compareRequestsByUrgency,
  sortRequestsByUrgency,
  type RequestWithUrgency,
} from "@/application/services/request-sorting";

export class RequestQueueService {
  constructor(private readonly medevio: MedevioGateway) {}

  async listPrioritized(): Promise<RequestWithUrgency[]> {
    const rows = await this.medevio.searchActiveRequests();
    const enriched = rows.map((row) => ({
      ...row,
      triage: quickListUrgency(row) as Pick<
        TriageAnalysis,
        "urgency" | "oneLineSummary"
      >,
    }));
    return sortRequestsByUrgency(enriched);
  }

  isDemo() {
    return this.medevio.mode === "demo";
  }
}

export { compareRequestsByUrgency };