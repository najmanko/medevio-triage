import type { SimulatePatientRequestInput } from "@/domain/demo/simulate-patient-request-schema";
import { SIMULATE_REQUEST_TYPE_LABELS_CS } from "@/domain/demo/simulate-patient-request-schema";
import type { StoredDemoRequest } from "@/application/ports/demo-request-store.port";
import { DEMO_TAGS } from "@/infrastructure/medevio/demo/seed-data";

function dobFromAgeYears(ageYears: number): string {
  const year = new Date().getFullYear() - ageYears;
  return `${year}-06-15`;
}

function buildTitle(input: SimulatePatientRequestInput): string {
  const label = SIMULATE_REQUEST_TYPE_LABELS_CS[input.requestType];
  if (input.requestType === "acute" && input.isChild && input.ageYears != null) {
    return `${label} — dítě ${input.ageYears} let`;
  }
  if (input.requestType === "prescription") {
    return "Žádost o recept";
  }
  if (input.requestType === "sick_leave") {
    return "Žádost o pracovní neschopnost";
  }
  return `${label} (simulace)`;
}

function ecrfForType(input: SimulatePatientRequestInput) {
  const map = {
    acute: { id: "sim-ecrf-acute", name: "Akutní konzultace", sid: "acute" },
    prescription: {
      id: "sim-ecrf-rx",
      name: "Žádost o recept",
      sid: "prescription",
    },
    sick_leave: {
      id: "sim-ecrf-sick",
      name: "Neschopenka",
      sid: "sick-leave",
    },
    general: { id: "sim-ecrf-gen", name: "Obecný dotaz", sid: "general" },
  } as const;
  return map[input.requestType];
}

function tagsForType(input: SimulatePatientRequestInput) {
  switch (input.requestType) {
    case "prescription":
      return [DEMO_TAGS[0]!];
    case "acute":
      return [DEMO_TAGS[1]!];
    case "sick_leave":
      return [DEMO_TAGS[2]!];
    default:
      return [];
  }
}

export function buildSimulatedStoredRequest(
  input: SimulatePatientRequestInput,
): StoredDemoRequest {
  const id = crypto.randomUUID();
  const createdAt = new Date().toISOString();
  const childAge = input.isChild ? (input.ageYears ?? 8) : undefined;
  const accountAgeYears = input.isChild ? 35 : (input.ageYears ?? 42);

  const patientNote = input.isChild
    ? `Simulovaný test — dítě ${childAge} let (účet rodiče). Fiktivní údaje, ne skutečná osoba.`
    : `Simulovaný test — fiktivní údaje, ne skutečná osoba.`;

  const message: StoredDemoRequest["messageThread"][number] = {
    id: crypto.randomUUID(),
    text: input.message,
    createdAt,
    senderType: "PATIENT",
    origin: "SIMULATION",
    readAt: null,
    sender: {
      id: `sim-patient-${id.slice(0, 8)}`,
      name: input.patientFirstName,
      surname: input.patientSurname,
    },
    attachment: null,
  };

  const stored: StoredDemoRequest = {
    id,
    title: buildTitle(input),
    createdAt,
    updatedAt: createdAt,
    hasUnreadMessage: true,
    priority: input.requestType === "acute" ? 2 : 3,
    priorityLabel: input.requestType === "acute" ? "Důležitá" : "Standardní",
    eventType: "PATIENT_REQUEST",
    state: { label: "Aktivní", value: "ACTIVE" },
    doneAt: null,
    patient: {
      id: `sim-p-${id.slice(0, 8)}`,
      name: input.patientFirstName,
      surname: input.patientSurname,
      dob: dobFromAgeYears(accountAgeYears),
      email: null,
      phone: null,
      identificationNumber: null,
      kind: "HUMAN",
      gender: input.patientSurname.match(/ová|á$/i) ? "FEMALE" : "MALE",
    },
    userECRF: ecrfForType(input),
    tags: tagsForType(input),
    summary: {
      plain: input.message.slice(0, 200),
    },
    patientNote,
    userNote: "[SIMULATION] Fiktivní testovací požadavek",
    isInClinic: true,
    questionnaire:
      input.requestType === "acute"
        ? [
            {
              label: "Popis obtíží",
              value: input.message.slice(0, 500),
            },
          ]
        : [],
    messageThread: [message],
  };

  return stored;
}