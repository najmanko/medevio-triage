import type { MedevioGateway } from "@/application/ports/medevio-gateway.port";
import type { DemoRequestStorePort } from "@/application/ports/demo-request-store.port";
import type { PatientRequestSimulationPort } from "@/application/ports/patient-request-simulation.port";
import type { SimulatePatientRequestInput } from "@/domain/demo/simulate-patient-request-schema";
import { buildSimulatedStoredRequest } from "@/infrastructure/medevio/demo/build-simulated-request";
import type {
  MedevioTag,
  PatientRequestDetail,
  PatientRequestListItem,
  PatientRequestMessage,
  PatientRequestSearchBody,
} from "@/domain/models/patient-request";
import { DEMO_TAGS } from "@/infrastructure/persistence/in-memory-demo-request-store";

function toListItem(
  request: PatientRequestDetail & { messageThread: PatientRequestMessage[] },
): PatientRequestListItem {
  const { messageThread: _, messages: __, questionnaire: ___, ...rest } = request;
  return rest;
}

export class DemoMedevioGateway
  implements MedevioGateway, PatientRequestSimulationPort
{
  readonly mode = "demo" as const;

  constructor(private readonly store: DemoRequestStorePort) {}

  async healthCheck() {
    return {
      ok: true,
      mode: "demo" as const,
      user: {
        id: "staff-demo-0001",
        name: "Jozef",
        surname: "Najman",
        email: "demo@klinika.example",
        isNurse: false,
      },
    };
  }

  private async activeRequests(body: PatientRequestSearchBody = {}) {
    const store = await this.store.load();
    let rows = [...store.values()].filter(
      (r) => r.state.value === "ACTIVE" && !r.doneAt,
    );
    if (body.filter?.hasUnreadMessage !== undefined) {
      rows = rows.filter(
        (r) => r.hasUnreadMessage === body.filter!.hasUnreadMessage,
      );
    }
    return rows;
  }

  async searchActiveRequests() {
    const rows = await this.activeRequests();
    return rows.map(toListItem);
  }

  async createSimulatedPatientRequest(input: SimulatePatientRequestInput) {
    const store = await this.store.load();
    const stored = buildSimulatedStoredRequest(input);
    store.set(stored.id, stored);
    await this.store.save(store);
    return this.getRequestDetail(stored.id);
  }

  async getRequestDetail(id: string) {
    const store = await this.store.load();
    const row = store.get(id);
    if (!row || row.state.value !== "ACTIVE") {
      throw new Error("PATIENT_REQUEST_NOT_FOUND");
    }
    return {
      ...toListItem(row),
      questionnaire: row.questionnaire,
      messages: row.messageThread,
    };
  }

  async listMessages(requestId: string) {
    const store = await this.store.load();
    const row = store.get(requestId);
    if (!row) throw new Error("PATIENT_REQUEST_NOT_FOUND");
    return [...row.messageThread].sort(
      (a, b) =>
        new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime(),
    );
  }

  async sendMessage(requestId: string, text: string, clientMessageId: string) {
    const store = await this.store.load();
    const row = store.get(requestId);
    if (!row) throw new Error("PATIENT_REQUEST_NOT_FOUND");

    const existing = row.messageThread.find((m) => m.id === clientMessageId);
    if (existing) return [existing];

    const message: PatientRequestMessage = {
      id: crypto.randomUUID(),
      text,
      createdAt: new Date().toISOString(),
      senderType: "STAFF",
      origin: "API",
      readAt: null,
      sender: {
        id: "staff-demo-0001",
        name: "Jozef",
        surname: "Najman",
      },
      attachment: null,
    };
    row.messageThread.push(message);
    row.updatedAt = message.createdAt;
    row.hasUnreadMessage = false;
    store.set(requestId, row);
    await this.store.save(store);
    return [message];
  }

  async patchRequest(
    requestId: string,
    patch: Parameters<MedevioGateway["patchRequest"]>[1],
  ) {
    const store = await this.store.load();
    const row = store.get(requestId);
    if (!row) throw new Error("PATIENT_REQUEST_NOT_FOUND");

    if (patch.addTagIds?.length) {
      const tagsById = new Map(DEMO_TAGS.map((t) => [t.id, t]));
      for (const id of patch.addTagIds) {
        const tag = tagsById.get(id);
        if (tag && !row.tags.some((t) => t.id === id)) {
          row.tags.push(tag);
        }
      }
    }
    if (patch.removeTagIds?.length) {
      row.tags = row.tags.filter((t) => !patch.removeTagIds!.includes(t.id));
    }
    if (patch.userNote !== undefined) {
      row.userNote = patch.userNote;
    }
    row.updatedAt = new Date().toISOString();
    store.set(requestId, row);
    await this.store.save(store);
    return this.getRequestDetail(requestId);
  }

  async resolveRequest(requestId: string) {
    const store = await this.store.load();
    const row = store.get(requestId);
    if (!row) throw new Error("PATIENT_REQUEST_NOT_FOUND");
    row.state = { label: "Vyřízeno", value: "DONE" };
    row.doneAt = new Date().toISOString();
    row.hasUnreadMessage = false;
    store.set(requestId, row);
    await this.store.save(store);
    return { status: "OK" as const };
  }

  async listTags(): Promise<MedevioTag[]> {
    return DEMO_TAGS;
  }

  async listOtherPatientRequests(requestId: string) {
    const store = await this.store.load();
    const current = store.get(requestId);
    if (!current) throw new Error("PATIENT_REQUEST_NOT_FOUND");
    return [...store.values()]
      .filter(
        (r) =>
          r.patient.id === current.patient.id &&
          r.id !== requestId &&
          r.state.value === "ACTIVE",
      )
      .map(toListItem);
  }
}