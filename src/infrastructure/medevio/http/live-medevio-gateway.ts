import type { MedevioGateway } from "@/application/ports/medevio-gateway.port";
import { MedevioClientError } from "@/domain/errors/medevio-client-error";
import type {
  MedevioTag,
  MedevioUserMe,
  PatientRequestDetail,
  PatientRequestListItem,
  PatientRequestMessage,
} from "@/domain/models/patient-request";
import type { MedevioConnectionConfig } from "@/infrastructure/config/app-config";
import { buildActivePatientRequestSearchBody } from "@/infrastructure/medevio/http/medevio-api-response";
import { MedevioHttpTransport } from "@/infrastructure/medevio/http/medevio-http-transport";

export class LiveMedevioGateway implements MedevioGateway {
  readonly mode = "live" as const;
  private readonly transport: MedevioHttpTransport;

  constructor(connection: MedevioConnectionConfig) {
    if (!connection.apiKey) {
      throw new Error("LiveMedevioGateway requires MEDEVIO_API_KEY");
    }
    this.transport = new MedevioHttpTransport({
      ...connection,
      apiKey: connection.apiKey,
    });
  }

  async healthCheck() {
    try {
      const user = await this.transport.request<MedevioUserMe>(
        "GET",
        "/user/me",
      );
      return { ok: true, mode: "live" as const, user };
    } catch (e) {
      if (e instanceof MedevioClientError) {
        return { ok: false, mode: "live" as const };
      }
      throw e;
    }
  }

  searchActiveRequests() {
    return this.transport.clinicRequest<PatientRequestListItem[]>(
      "POST",
      "/patientRequests/search",
      buildActivePatientRequestSearchBody(),
    );
  }

  getRequestDetail(id: string) {
    return this.transport.clinicRequest<PatientRequestDetail>(
      "GET",
      `/patientRequests/${id}`,
      undefined,
      { includeSummary: "true" },
    );
  }

  listMessages(id: string) {
    return this.transport.clinicRequest<PatientRequestMessage[]>(
      "GET",
      `/patientRequests/${id}/messages`,
      undefined,
      { limit: "100" },
    );
  }

  sendMessage(id: string, text: string, clientMessageId: string) {
    return this.transport.clinicRequest<PatientRequestMessage[]>(
      "POST",
      `/patientRequests/${id}/messages`,
      { text, clientMessageId, medicalRecordIds: [] },
    );
  }

  patchRequest(
    id: string,
    body: Parameters<MedevioGateway["patchRequest"]>[1],
  ) {
    return this.transport.clinicRequest<PatientRequestDetail>(
      "PATCH",
      `/patientRequests/${id}`,
      body,
    );
  }

  resolveRequest(id: string) {
    return this.transport.clinicRequest<{ status: "OK" }>(
      "PUT",
      `/patientRequests/${id}/resolve`,
    );
  }

  listTags() {
    return this.transport.clinicRequest<MedevioTag[]>("GET", "/tags", undefined, {
      type: "patient_request",
    });
  }

  listOtherPatientRequests(id: string) {
    return this.transport.clinicRequest<PatientRequestListItem[]>(
      "GET",
      `/patientRequests/${id}/patient-requests`,
    );
  }
}