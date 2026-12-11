import type { PatientRequestSimulationPort } from "@/application/ports/patient-request-simulation.port";
import type { MedevioGateway } from "@/application/ports/medevio-gateway.port";
import type { AnalysisSourceId } from "@/application/ports/triage-analyzer.port";
import { TriageAnalysisService } from "@/application/services/triage-analysis.service";
import type { SimulatePatientRequestInput } from "@/domain/demo/simulate-patient-request-schema";
import type { TriageAnalysis } from "@/domain/triage/triage-analysis-schema";
import type {
  MedevioTag,
  PatientRequestListItem,
  PatientRequestMessage,
} from "@/domain/models/patient-request";
import type { RequestWithUrgency } from "@/application/services/request-sorting";

export class DemoSimulationNotAvailableError extends Error {
  constructor() {
    super("Simulace je dostupná pouze v demo režimu.");
    this.name = "DemoSimulationNotAvailableError";
  }
}

export type SimulatePatientRequestResult = {
  demo: true;
  request: RequestWithUrgency;
  detailRequest: PatientRequestListItem & {
    questionnaire?: { label: string; value: string | { label: string; value: string } }[];
  };
  messages: PatientRequestMessage[];
  otherRequests: PatientRequestListItem[];
  tags: MedevioTag[];
  analysis: TriageAnalysis;
  analysisSource: AnalysisSourceId;
};

export class SimulatePatientRequestUseCase {
  constructor(
    private readonly medevio: MedevioGateway,
    private readonly simulation: PatientRequestSimulationPort | null,
    private readonly triageAnalysis: TriageAnalysisService,
  ) {}

  async execute(
    input: SimulatePatientRequestInput,
  ): Promise<SimulatePatientRequestResult> {
    if (this.medevio.mode !== "demo" || !this.simulation) {
      throw new DemoSimulationNotAvailableError();
    }

    const created = await this.simulation.createSimulatedPatientRequest(input);
    const messages = await this.medevio.listMessages(created.id);
    const [tags, otherRequests, detail] = await Promise.all([
      this.medevio.listTags(),
      this.medevio.listOtherPatientRequests(created.id),
      this.medevio.getRequestDetail(created.id),
    ]);

    const { analysis, source } = await this.triageAnalysis.analyze({
      request: detail,
      messages,
      tags,
    });

    const listItem: RequestWithUrgency = {
      id: detail.id,
      title: detail.title,
      createdAt: detail.createdAt,
      updatedAt: detail.updatedAt,
      hasUnreadMessage: detail.hasUnreadMessage,
      priority: detail.priority,
      priorityLabel: detail.priorityLabel,
      eventType: detail.eventType,
      state: detail.state,
      doneAt: detail.doneAt,
      patient: detail.patient,
      userECRF: detail.userECRF,
      tags: detail.tags,
      summary: detail.summary,
      patientNote: detail.patientNote,
      userNote: detail.userNote,
      isInClinic: detail.isInClinic,
      triage: {
        urgency: analysis.urgency,
        oneLineSummary: analysis.oneLineSummary,
      },
    };

    return {
      demo: true,
      request: listItem,
      detailRequest: {
        ...detail,
        questionnaire: detail.questionnaire ?? [],
      },
      messages,
      otherRequests,
      tags,
      analysis,
      analysisSource: source,
    };
  }
}