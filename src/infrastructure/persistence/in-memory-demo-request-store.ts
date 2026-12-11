import type {
  DemoRequestStorePort,
  StoredDemoRequest,
} from "@/application/ports/demo-request-store.port";
import { DEMO_TAGS, SEED_REQUESTS } from "@/infrastructure/medevio/demo/seed-data";

const globalState = globalThis as unknown as {
  __triageDemoStore?: Map<string, StoredDemoRequest>;
};

function seedStore(): Map<string, StoredDemoRequest> {
  const map = new Map<string, StoredDemoRequest>();
  for (const item of SEED_REQUESTS) {
    map.set(item.id, structuredClone(item));
  }
  return map;
}

export class InMemoryDemoRequestStore implements DemoRequestStorePort {
  private getMap(): Map<string, StoredDemoRequest> {
    if (!globalState.__triageDemoStore) {
      globalState.__triageDemoStore = seedStore();
    }
    return globalState.__triageDemoStore;
  }

  async load() {
    return new Map(this.getMap());
  }

  async save(requests: Map<string, StoredDemoRequest>) {
    globalState.__triageDemoStore = new Map(requests);
  }
}

export { DEMO_TAGS };