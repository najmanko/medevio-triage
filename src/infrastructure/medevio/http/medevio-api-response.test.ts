import { describe, expect, it } from "vitest";
import { MedevioClientError } from "@/domain/errors/medevio-client-error";
import {
  buildActivePatientRequestSearchBody,
  parseMedevioErrorPayload,
  unwrapMedevioData,
} from "@/infrastructure/medevio/http/medevio-api-response";

describe("medevio API response mapping", () => {
  it("unwrapMedevioData vrátí data obálku", () => {
    expect(unwrapMedevioData<{ id: string }>({ data: { id: "x" } })).toEqual({
      id: "x",
    });
  });

  it("parseMedevioErrorPayload vytvoří MedevioClientError", () => {
    expect(() =>
      parseMedevioErrorPayload({ error: "Forbidden", code: "FORBIDDEN" }, 403),
    ).toThrow(MedevioClientError);
  });

  it("buildActivePatientRequestSearchBody obsahuje ACTIVE filtr", () => {
    const body = buildActivePatientRequestSearchBody();
    expect(body.filter?.state).toBe("ACTIVE");
    expect(body.locale).toBe("cs");
  });
});