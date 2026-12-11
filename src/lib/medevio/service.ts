import { getMedevioConfig } from "@/lib/config";
import { MedevioClientError } from "@/lib/medevio/errors";
import { MedevioHttpClient } from "@/lib/medevio/http-client";
import { mockMedevio } from "@/lib/medevio/mock/store";
import type {
  MedevioTag,
  MedevioUserMe,
  PatientRequestDetail,
  PatientRequestListItem,
  PatientRequestMessage,
  PatientRequestSearchBody,
} from "@/lib/medevio/types";

export function isDemoMode() {
  return getMedevioConfig().isDemo;
}

async function getHttpClient() {
  return new MedevioHttpClient();
}

export const medevioService = {
  isDemo: isDemoMode,

  async healthCheck(): Promise<{ ok: boolean; mode: "demo" | "live"; user?: MedevioUserMe }> {
    if (isDemoMode()) {
      const user = await mockMedevio.getMe();
      return { ok: true, mode: "demo", user };
    }
    try {
      const client = await getHttpClient();
      const user = await client.request<MedevioUserMe>("GET", "/user/me");
      return { ok: true, mode: "live", user };
    } catch (e) {
      const err = e as MedevioClientError;
      return { ok: false, mode: "live", user: undefined };
    }
  },

  async searchActiveRequests(): Promise<PatientRequestListItem[]> {
    const body: PatientRequestSearchBody = {
      filter: { state: "ACTIVE", archivationStatus: ["NotArchived"] },
      pagination: { limit: 100, offset: 0 },
      locale: "cs",
    };

    if (isDemoMode()) {
      return mockMedevio.searchPatientRequests(body);
    }

    const client = await getHttpClient();
    return client.clinicRequest<PatientRequestListItem[]>(
      "POST",
      "/patientRequests/search",
      body,
    );
  },

  async getRequestDetail(id: string): Promise<PatientRequestDetail> {
    if (isDemoMode()) {
      return mockMedevio.getPatientRequest(id);
    }
    const client = await getHttpClient();
    const detail = await client.clinicRequest<PatientRequestDetail>(
      "GET",
      `/patientRequests/${id}`,
      undefined,
      { includeSummary: "true" },
    );
    return detail;
  },

  async listMessages(id: string): Promise<PatientRequestMessage[]> {
    if (isDemoMode()) {
      return mockMedevio.listMessages(id);
    }
    const client = await getHttpClient();
    return client.clinicRequest<PatientRequestMessage[]>(
      "GET",
      `/patientRequests/${id}/messages`,
      undefined,
      { limit: "100" },
    );
  },

  async sendMessage(
    id: string,
    text: string,
    clientMessageId: string,
  ): Promise<PatientRequestMessage[]> {
    if (isDemoMode()) {
      return mockMedevio.sendMessage(id, text, clientMessageId);
    }
    const client = await getHttpClient();
    return client.clinicRequest<PatientRequestMessage[]>(
      "POST",
      `/patientRequests/${id}/messages`,
      { text, clientMessageId, medicalRecordIds: [] },
    );
  },

  async patchRequest(
    id: string,
    body: { addTagIds?: string[]; removeTagIds?: string[]; userNote?: string | null },
  ): Promise<PatientRequestDetail> {
    if (isDemoMode()) {
      return mockMedevio.patchPatientRequest(id, body);
    }
    const client = await getHttpClient();
    return client.clinicRequest<PatientRequestDetail>(
      "PATCH",
      `/patientRequests/${id}`,
      body,
    );
  },

  async resolveRequest(id: string): Promise<{ status: "OK" }> {
    if (isDemoMode()) {
      return mockMedevio.resolvePatientRequest(id);
    }
    const client = await getHttpClient();
    return client.clinicRequest<{ status: "OK" }>(
      "PUT",
      `/patientRequests/${id}/resolve`,
    );
  },

  async listTags(): Promise<MedevioTag[]> {
    if (isDemoMode()) {
      return mockMedevio.listTags();
    }
    const client = await getHttpClient();
    return client.clinicRequest<MedevioTag[]>("GET", "/tags", undefined, {
      type: "patient_request",
    });
  },

  async listOtherPatientRequests(id: string): Promise<PatientRequestListItem[]> {
    if (isDemoMode()) {
      return mockMedevio.listPatientOtherRequests(id);
    }
    const client = await getHttpClient();
    return client.clinicRequest<PatientRequestListItem[]>(
      "GET",
      `/patientRequests/${id}/patient-requests`,
    );
  },
};