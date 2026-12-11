import { describe, expect, it } from "vitest";
import { medevioService } from "@/lib/medevio/service";

describe("medevioService demo mode", () => {
  it("vrací aktivní demo požadavky s filtrem state ACTIVE", async () => {
    const rows = await medevioService.searchActiveRequests();
    expect(rows.length).toBeGreaterThanOrEqual(8);
    expect(rows.every((r) => r.state.value === "ACTIVE")).toBe(true);
  });

  it("umí odeslat zprávu a vyřešit požadavek v paměti", async () => {
    const rows = await medevioService.searchActiveRequests();
    const target = rows[0]!;
    const sent = await medevioService.sendMessage(
      target.id,
      "Testovací odpověď ordinace",
      "test-client-id-1",
    );
    expect(sent[0]?.text).toContain("Testovací odpověď");
    const resolved = await medevioService.resolveRequest(target.id);
    expect(resolved.status).toBe("OK");
    const after = await medevioService.searchActiveRequests();
    expect(after.some((r) => r.id === target.id)).toBe(false);
  });
});