import { MedevioClientError } from "@/domain/errors/medevio-client-error";
import type { MedevioApiError } from "@/domain/models/patient-request";

export function unwrapMedevioData<T>(json: unknown): T {
  if (
    json &&
    typeof json === "object" &&
    "data" in (json as Record<string, unknown>)
  ) {
    return (json as { data: T }).data;
  }
  return json as T;
}

export function parseMedevioErrorPayload(json: unknown, status: number): never {
  if (json && typeof json === "object" && "error" in json) {
    const err = json as MedevioApiError;
    throw new MedevioClientError(err.error, status, err.code);
  }
  throw new MedevioClientError(`Medevio API error (${status})`, status);
}

export function buildActivePatientRequestSearchBody() {
  return {
    filter: {
      state: "ACTIVE" as const,
      archivationStatus: ["NotArchived" as const],
    },
    pagination: { limit: 100, offset: 0 },
    locale: "cs" as const,
  };
}