import { z } from "zod";

export const SIMULATE_REQUEST_TYPES = [
  "acute",
  "prescription",
  "sick_leave",
  "general",
] as const;

export type SimulateRequestType = (typeof SIMULATE_REQUEST_TYPES)[number];

export const simulatePatientRequestSchema = z.object({
  patientFirstName: z
    .string()
    .trim()
    .min(1, "Zadejte křestní jméno")
    .max(40),
  patientSurname: z
    .string()
    .trim()
    .min(1, "Zadejte příjmení")
    .max(60),
  isChild: z.boolean().optional().default(false),
  ageYears: z.number().int().min(0).max(120).optional(),
  requestType: z.enum(SIMULATE_REQUEST_TYPES),
  message: z
    .string()
    .trim()
    .min(5, "Zpráva je příliš krátká")
    .max(2000, "Zpráva může mít nejvýše 2000 znaků"),
});

export type SimulatePatientRequestInput = z.infer<
  typeof simulatePatientRequestSchema
>;

export const SIMULATE_REQUEST_TYPE_LABELS_CS: Record<
  SimulateRequestType,
  string
> = {
  acute: "Akutní konzultace",
  prescription: "Recept",
  sick_leave: "Neschopenka",
  general: "Obecný dotaz",
};