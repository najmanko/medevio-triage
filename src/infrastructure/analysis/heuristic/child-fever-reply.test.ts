import { describe, expect, it } from "vitest";
import { buildHeuristicAnalysis } from "@/infrastructure/analysis/heuristic-triage-analyzer";
import {
  REPLY_TEMPLATE_REGISTRY,
  selectReplyTemplate,
} from "@/infrastructure/analysis/heuristic/reply-registry";
import { buildReplyContext } from "@/infrastructure/analysis/heuristic/reply-context";
import { collectAnalysisText } from "@/infrastructure/analysis/heuristic-triage-analyzer";
import type { PatientRequestDetail } from "@/domain/models/patient-request";

const childFeverRequest = {
  id: "b2000001-0000-4000-8000-000000000002",
  title: "Horečka u dítěte (5 let)",
  createdAt: "2026-12-10T10:00:00.000Z",
  updatedAt: "2026-12-10T11:00:00.000Z",
  hasUnreadMessage: true,
  priority: 2,
  eventType: "PATIENT_REQUEST",
  state: { label: "Aktivní", value: "ACTIVE" },
  doneAt: null,
  patient: {
    id: "c3000001-0000-4000-8000-000000000002",
    name: "Marie",
    surname: "Svobodová",
    dob: "1990-07-03",
    email: null,
    phone: null,
    identificationNumber: null,
    kind: "HUMAN" as const,
  },
  userECRF: { id: "e2", name: "Akutní konzultace" },
  tags: [],
  summary: { plain: "Dítě má horečku 39 °C a bolest krku." },
  patientNote: "Syn (5 let), teplota od včerejška večer.",
  userNote: null,
  questionnaire: [
    { label: "Teplota", value: "39,1 °C" },
    { label: "Příznaky", value: "Bolest krku, mírný kašel" },
  ],
} satisfies PatientRequestDetail;

const childFeverMessages = [
  {
    id: "m002",
    text: "Dobrý den, máme doma horečku u pětiletého syna. Máme čekat na pohotovost?",
    senderType: "PATIENT" as const,
    createdAt: "2026-12-10T09:00:00.000Z",
  },
  {
    id: "m003",
    text: "Teplota stále 39 °C po Paralen, dítě je ospalé.",
    senderType: "PATIENT" as const,
    createdAt: "2026-12-10T11:00:00.000Z",
  },
];

describe("child fever heuristic reply", () => {
  it("vybere šablonu child-fever z registru", () => {
    const analysis = buildHeuristicAnalysis(childFeverRequest, childFeverMessages);
    const ctx = buildReplyContext(
      childFeverRequest,
      childFeverMessages,
      analysis.urgency,
      analysis.redFlags,
      collectAnalysisText,
    );
    expect(selectReplyTemplate(ctx).id).toBe("child-fever");
  });

  it("registr obsahuje šablony včetně generic fallback na konci", () => {
    const ids = REPLY_TEMPLATE_REGISTRY.map((t) => t.id);
    expect(ids[ids.length - 1]).toBe("generic-fallback");
    expect(ids).toContain("child-fever");
  });

  it("vrací konkrétní bezpečnou odpověď pro rodiče, ne generickou", () => {
    const analysis = buildHeuristicAnalysis(childFeverRequest, childFeverMessages);
    expect(analysis.suggestedReplyCs).toContain("paní Svobodová");
    expect(analysis.suggestedReplyCs).not.toContain("paní/pane");
    expect(analysis.suggestedReplyCs).toContain("paracetamol");
    expect(analysis.suggestedReplyCs).toContain("155");
    expect(analysis.suggestedReplyCs).not.toContain(
      "Váš požadavek evidujeme a odpovíme co nejdříve",
    );
    expect(analysis.missingInformation).toContain("Váha dítěte/pacienta (pro dávkování léků)");
  });
});