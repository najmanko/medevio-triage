import { describe, expect, it } from "vitest";
import type { TriageAnalysis } from "@/domain/triage/triage-analysis-schema";
import type { PatientRequestListItem } from "@/domain/models/patient-request";
import {
  compareRequestsByUrgency,
  sortRequestsByUrgency,
} from "@/application/services/request-sorting";

const base = (id: string, overrides: Partial<PatientRequestListItem> = {}) =>
  ({
    id,
    title: id,
    createdAt: "2026-12-10T10:00:00.000Z",
    updatedAt: "2026-12-10T10:00:00.000Z",
    hasUnreadMessage: false,
    priority: 3,
    eventType: "PATIENT_REQUEST",
    state: { label: "Aktivní", value: "ACTIVE" },
    doneAt: null,
    patient: {
      id: "p",
      name: "A",
      surname: "B",
      dob: null,
      email: null,
      phone: null,
      identificationNumber: null,
      kind: "HUMAN",
    },
    userECRF: { id: "e", name: "Typ" },
    tags: [],
    ...overrides,
  }) satisfies PatientRequestListItem;

const triage = (urgency: TriageAnalysis["urgency"]) => ({
  urgency,
  oneLineSummary: "Shrnutí",
});

describe("request sorting", () => {
  it("řadí urgent před today před routine", () => {
    const items = sortRequestsByUrgency([
      { ...base("r"), triage: triage("routine") },
      { ...base("u"), triage: triage("urgent") },
      { ...base("t"), triage: triage("today") },
    ]);
    expect(items.map((i) => i.id)).toEqual(["u", "t", "r"]);
  });

  it("upřednostní nepřečtené v rámci stejné priority", () => {
    expect(
      compareRequestsByUrgency(
        { ...base("a"), hasUnreadMessage: false, triage: triage("today") },
        { ...base("b"), hasUnreadMessage: true, triage: triage("today") },
      ),
    ).toBeGreaterThan(0);
  });
});