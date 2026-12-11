import type {
  MedevioTag,
  MedevioUserMe,
  PatientRequestDetail,
  PatientRequestListItem,
  PatientRequestMessage,
} from "@/domain/models/patient-request";

export interface PatchPatientRequestInput {
  addTagIds?: string[];
  removeTagIds?: string[];
  userNote?: string | null;
}

export interface MedevioHealthCheck {
  ok: boolean;
  mode: "demo" | "live";
  user?: MedevioUserMe;
}

export interface MedevioGateway {
  readonly mode: "demo" | "live";
  healthCheck(): Promise<MedevioHealthCheck>;
  searchActiveRequests(): Promise<PatientRequestListItem[]>;
  getRequestDetail(id: string): Promise<PatientRequestDetail>;
  listMessages(id: string): Promise<PatientRequestMessage[]>;
  sendMessage(
    id: string,
    text: string,
    clientMessageId: string,
  ): Promise<PatientRequestMessage[]>;
  patchRequest(
    id: string,
    patch: PatchPatientRequestInput,
  ): Promise<PatientRequestDetail>;
  resolveRequest(id: string): Promise<{ status: "OK" }>;
  listTags(): Promise<MedevioTag[]>;
  listOtherPatientRequests(id: string): Promise<PatientRequestListItem[]>;
}