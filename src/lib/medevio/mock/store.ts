import { randomUUID } from "crypto";
import { DEMO_TAGS, SEED_REQUESTS } from "@/lib/medevio/mock/seed";
import type {
  MedevioTag,
  MedevioUserMe,
  PatientRequestDetail,
  PatientRequestListItem,
  PatientRequestMessage,
  PatientRequestSearchBody,
} from "@/lib/medevio/types";

type StoredRequest = PatientRequestDetail & {
  messageThread: PatientRequestMessage[];
};

const globalStore = globalThis as unknown as {
  __triageMockStore?: Map<string, StoredRequest>;
};

function getStore(): Map<string, StoredRequest> {
  if (!globalStore.__triageMockStore) {
    const map = new Map<string, StoredRequest>();
    for (const item of SEED_REQUESTS) {
      map.set(item.id, structuredClone(item));
    }
    globalStore.__triageMockStore = map;
  }
  return globalStore.__triageMockStore;
}

function toListItem(r: StoredRequest): PatientRequestListItem {
  const { messageThread: _, messages: __, questionnaire: ___, ...rest } = r;
  return rest;
}

export const mockMedevio = {
  isDemo: true as const,

  async getMe(): Promise<MedevioUserMe> {
    return {
      id: "staff-demo-0001",
      name: "Jozef",
      surname: "Najman",
      email: "demo@klinika.example",
      isNurse: false,
    };
  },

  async searchPatientRequests(
    body: PatientRequestSearchBody = {},
  ): Promise<PatientRequestListItem[]> {
    const store = getStore();
    let rows = [...store.values()].filter(
      (r) => r.state.value === "ACTIVE" && !r.doneAt,
    );

    if (body.filter?.hasUnreadMessage !== undefined) {
      rows = rows.filter(
        (r) => r.hasUnreadMessage === body.filter!.hasUnreadMessage,
      );
    }

    return rows.map(toListItem);
  },

  async getPatientRequest(id: string): Promise<PatientRequestDetail> {
    const store = getStore();
    const row = store.get(id);
    if (!row || row.state.value !== "ACTIVE") {
      throw new Error("PATIENT_REQUEST_NOT_FOUND");
    }
    return {
      ...toListItem(row),
      questionnaire: row.questionnaire,
      messages: row.messageThread,
    };
  },

  async listMessages(requestId: string): Promise<PatientRequestMessage[]> {
    const store = getStore();
    const row = store.get(requestId);
    if (!row) throw new Error("PATIENT_REQUEST_NOT_FOUND");
    return [...row.messageThread].sort(
      (a, b) =>
        new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime(),
    );
  },

  async sendMessage(
    requestId: string,
    text: string,
    clientMessageId: string,
  ): Promise<PatientRequestMessage[]> {
    const store = getStore();
    const row = store.get(requestId);
    if (!row) throw new Error("PATIENT_REQUEST_NOT_FOUND");

    const existing = row.messageThread.find(
      (m) => m.id === clientMessageId || m.text === text,
    );
    if (existing) {
      return [existing];
    }

    const message: PatientRequestMessage = {
      id: randomUUID(),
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
    return [message];
  },

  async patchPatientRequest(
    requestId: string,
    patch: { addTagIds?: string[]; removeTagIds?: string[]; userNote?: string | null },
  ): Promise<PatientRequestDetail> {
    const store = getStore();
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
    return this.getPatientRequest(requestId);
  },

  async resolvePatientRequest(requestId: string): Promise<{ status: "OK" }> {
    const store = getStore();
    const row = store.get(requestId);
    if (!row) throw new Error("PATIENT_REQUEST_NOT_FOUND");
    row.state = { label: "Vyřízeno", value: "DONE" };
    row.doneAt = new Date().toISOString();
    row.hasUnreadMessage = false;
    store.set(requestId, row);
    return { status: "OK" };
  },

  async listTags(): Promise<MedevioTag[]> {
    return DEMO_TAGS;
  },

  async listPatientOtherRequests(
    requestId: string,
  ): Promise<PatientRequestListItem[]> {
    const store = getStore();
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
  },
};