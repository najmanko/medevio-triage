import type { PatientRequestDetail } from "@/domain/models/patient-request";
import type { PatientRequestMessage } from "@/domain/models/patient-request";

export type StoredDemoRequest = PatientRequestDetail & {
  messageThread: PatientRequestMessage[];
};

export interface DemoRequestStorePort {
  load(): Promise<Map<string, StoredDemoRequest>>;
  save(requests: Map<string, StoredDemoRequest>): Promise<void>;
}