import { describe, expect, it } from "vitest";
import { DemoMedevioGateway } from "@/infrastructure/medevio/demo/demo-medevio-gateway";
import { InMemoryDemoRequestStore } from "@/infrastructure/persistence/in-memory-demo-request-store";
import { resetApplicationForTests } from "@/composition/create-application";

describe("DemoMedevioGateway", () => {
  it("vrací aktivní demo požadavky", async () => {
    resetApplicationForTests();
    const gateway = new DemoMedevioGateway(new InMemoryDemoRequestStore());
    const rows = await gateway.searchActiveRequests();
    expect(rows.length).toBeGreaterThanOrEqual(8);
    expect(rows.every((r) => r.state.value === "ACTIVE")).toBe(true);
  });

  it("umí odeslat zprávu a vyřešit požadavek", async () => {
    const store = new InMemoryDemoRequestStore();
    const gateway = new DemoMedevioGateway(store);
    const target = (await gateway.searchActiveRequests())[0]!;

    const sent = await gateway.sendMessage(
      target.id,
      "Testovací odpověď ordinace",
      "test-client-id-demo",
    );
    expect(sent[0]?.text).toContain("Testovací odpověď");

    await gateway.resolveRequest(target.id);
    const after = await gateway.searchActiveRequests();
    expect(after.some((r) => r.id === target.id)).toBe(false);
  });
});