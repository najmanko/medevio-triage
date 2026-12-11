import { describe, expect, it } from "vitest";
import type { MedevioPatient } from "@/domain/models/patient-request";
import { SalutationService } from "@/domain/salutation/salutation-service";

const patient = (overrides: Partial<MedevioPatient> = {}): MedevioPatient => ({
  id: "p1",
  name: "Marie",
  surname: "Svobodová",
  dob: "1990-07-03",
  email: null,
  phone: null,
  identificationNumber: null,
  kind: "HUMAN",
  ...overrides,
});

describe("SalutationService", () => {
  const service = new SalutationService();

  it("použije paní dle příjmení -ová", () => {
    expect(
      service.buildOpening({
        patient: patient({ surname: "Svobodová" }),
        isChildCase: false,
      }),
    ).toBe("Dobrý den, paní Svobodová,");
  });

  it("použije pane pro mužské příjmení", () => {
    expect(
      service.buildOpening({
        patient: patient({ name: "Jan", surname: "Dvořák" }),
        isChildCase: false,
      }),
    ).toBe("Dobrý den, pane Dvořák,");
  });

  it("preferuje gender z Medevio před odvozením z příjmení", () => {
    expect(
      service.resolveFormalTitle(
        patient({ surname: "Novotný", gender: "FEMALE" }),
      ),
    ).toBe("paní");
  });

  it("u dětského případu s dospělým účtem osloví rodiče", () => {
    expect(
      service.buildOpening({
        patient: patient({ surname: "Svobodová" }),
        isChildCase: true,
      }),
    ).toBe("Dobrý den, paní Svobodová,");
  });

  it("u dětského případu bez známého rodiče použije neutrální oslovení", () => {
    expect(
      service.buildOpening({
        patient: patient({
          name: "Adam",
          surname: "Malý",
          dob: "2020-01-01",
        }),
        isChildCase: true,
      }),
    ).toBe("Dobrý den,");
  });
});