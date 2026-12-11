import type { TriageAnalysis } from "@/lib/ai/triage-schema";
import { tryGetCloudflareEnv } from "@/lib/cloudflare/env";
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

const STORE_KEY = "demo:requests:v1";
const ANALYSIS_PREFIX = "analysis:v1:";

const memoryStores = globalThis as unknown as {
  __triageMockStore?: Map<string, StoredRequest>;
  __triageAnalysisCache?: Map<string, TriageAnalysis>;
};

function getMemoryStore(): Map<string, StoredRequest> {
  if (!memoryStores.__triageMockStore) {
    const map = new Map<string, StoredRequest>();
    for (const item of SEED_REQUESTS) {
      map.set(item.id, structuredClone(item));
    }
    memoryStores.__triageMockStore = map;
  }
  return memoryStores.__triageMockStore;
}

function getMemoryAnalysisCache(): Map<string, TriageAnalysis> {
  if (!memoryStores.__triageAnalysisCache) {
    memoryStores.__triageAnalysisCache = new Map();
  }
  return memoryStores.__triageAnalysisCache;
}

function getDemoKv(): KVNamespace | null {
  return tryGetCloudflareEnv()?.DEMO_KV ?? null;
}

async function loadStoreMap(): Promise<Map<string, StoredRequest>> {
  const kv = getDemoKv();
  if (!kv) return getMemoryStore();

  const raw = await kv.get<Record<string, StoredRequest>>(STORE_KEY, "json");
  if (!raw || Object.keys(raw).length === 0) {
    const seeded = getMemoryStore();
    await persistStoreMap(seeded);
    return seeded;
  }
  return new Map(Object.entries(raw));
}

async function persistStoreMap(map: Map<string, StoredRequest>) {
  const kv = getDemoKv();
  if (!kv) {
    memoryStores.__triageMockStore = map;
    return;
  }
  const obj = Object.fromEntries(map.entries());
  await kv.put(STORE_KEY, JSON.stringify(obj));
}

function toListItem(r: StoredRequest): PatientRequestListItem {
  const { messageThread: _, messages: __, questionnaire: ___, ...rest } = r;
  return rest;
}

function newMessageId() {
  return crypto.randomUUID();
}

export const demoKvStore = {
  async getCachedAnalysis(key: string): Promise<TriageAnalysis | null> {
    const kv = getDemoKv();
    if (kv) {
      return (await kv.get<TriageAnalysis>(`${ANALYSIS_PREFIX}${key}`, "json")) ?? null;
    }
    return getMemoryAnalysisCache().get(key) ?? null;
  },

  async setCachedAnalysis(key: string, analysis: TriageAnalysis) {
    const kv = getDemoKv();
    if (kv) {
      await kv.put(`${ANALYSIS_PREFIX}${key}`, JSON.stringify(analysis), {
        expirationTtl: 60 * 60 * 24 * 7,
      });
      return;
    }
    getMemoryAnalysisCache().set(key, analysis);
  },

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
    const store = await loadStoreMap();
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
    const store = await loadStoreMap();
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
    const store = await loadStoreMap();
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
    const store = await loadStoreMap();
    const row = store.get(requestId);
    if (!row) throw new Error("PATIENT_REQUEST_NOT_FOUND");

    const existing = row.messageThread.find((m) => m.id === clientMessageId);
    if (existing) return [existing];

    const message: PatientRequestMessage = {
      id: newMessageId(),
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
    await persistStoreMap(store);
    return [message];
  },

  async patchPatientRequest(
    requestId: string,
    patch: {
      addTagIds?: string[];
      removeTagIds?: string[];
      userNote?: string | null;
    },
  ): Promise<PatientRequestDetail> {
    const store = await loadStoreMap();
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
    await persistStoreMap(store);
    return this.getPatientRequest(requestId);
  },

  async resolvePatientRequest(requestId: string): Promise<{ status: "OK" }> {
    const store = await loadStoreMap();
    const row = store.get(requestId);
    if (!row) throw new Error("PATIENT_REQUEST_NOT_FOUND");
    row.state = { label: "Vyřízeno", value: "DONE" };
    row.doneAt = new Date().toISOString();
    row.hasUnreadMessage = false;
    store.set(requestId, row);
    await persistStoreMap(store);
    return { status: "OK" };
  },

  async listTags(): Promise<MedevioTag[]> {
    return DEMO_TAGS;
  },

  async listPatientOtherRequests(
    requestId: string,
  ): Promise<PatientRequestListItem[]> {
    const store = await loadStoreMap();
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