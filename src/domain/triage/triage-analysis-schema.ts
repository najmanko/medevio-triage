import { z } from "zod";

export const urgencyBucketSchema = z.enum(["urgent", "today", "routine"]);

export const triageAnalysisSchema = z.object({
  urgency: urgencyBucketSchema.describe(
    "urgent = okamžitá pozornost (red flags), today = vyřídit dnes, routine = standardní fronta",
  ),
  oneLineSummary: z.string().max(200).describe("Jednovětné shrnutí v češtině"),
  categoryLabel: z.string().describe("Doporučená kategorie požadavku v češtině"),
  suggestedTagNames: z
    .array(z.string())
    .max(5)
    .describe("Názvy štítků z kliniky, pokud sedí"),
  redFlags: z
    .array(z.string())
    .describe("Možná varovná příznaky; prázdné pokud žádné"),
  missingInformation: z
    .array(z.string())
    .describe("Co doplnit u pacienta; prázdné pokud nic"),
  suggestedReplyCs: z
    .string()
    .max(700)
    .describe(
      "Návrh odpovědi personálu pacientovi v češtině; konzervativní, bez diagnózy",
    ),
  reasoningNote: z
    .string()
    .max(300)
    .describe("Krátké vysvětlení priority pro personál"),
});

export type TriageAnalysis = z.infer<typeof triageAnalysisSchema>;
export type UrgencyBucket = z.infer<typeof urgencyBucketSchema>;

export const URGENCY_LABELS_CS: Record<UrgencyBucket, string> = {
  urgent: "Naléhavé",
  today: "Dnes",
  routine: "Rutina",
};

export const URGENCY_ORDER: Record<UrgencyBucket, number> = {
  urgent: 0,
  today: 1,
  routine: 2,
};