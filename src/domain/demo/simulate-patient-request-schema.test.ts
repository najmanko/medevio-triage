import { describe, expect, it } from "vitest";
import { simulatePatientRequestSchema } from "@/domain/demo/simulate-patient-request-schema";

describe("simulatePatientRequestSchema", () => {
  it("odmítne prázdnou zprávu", () => {
    const result = simulatePatientRequestSchema.safeParse({
      patientFirstName: "Jan",
      patientSurname: "Novák",
      requestType: "general",
      message: "hi",
    });
    expect(result.success).toBe(false);
  });

  it("přijme platná fiktivní data", () => {
    const result = simulatePatientRequestSchema.safeParse({
      patientFirstName: "Marie",
      patientSurname: "Svobodová",
      isChild: true,
      ageYears: 5,
      requestType: "acute",
      message: "Dítě má horečku 39 °C a bolest krku.",
    });
    expect(result.success).toBe(true);
  });

  it("omezí délku zprávy", () => {
    const result = simulatePatientRequestSchema.safeParse({
      patientFirstName: "Jan",
      patientSurname: "Novák",
      requestType: "general",
      message: "x".repeat(2001),
    });
    expect(result.success).toBe(false);
  });
});