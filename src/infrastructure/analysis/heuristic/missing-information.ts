import type { PatientRequestDetail } from "@/domain/models/patient-request";

export function buildMissingInformation(
  lowerBlob: string,
  request: PatientRequestDetail,
): string[] {
  const missing: string[] = [];

  if (/foto|příloh|přiložil/.test(lowerBlob) && !/vidím|náhled/.test(lowerBlob)) {
    missing.push("Upřesnit, zda je fotografie dostatečně čitelná");
  }

  if (/recept|metformin|euthyrox/i.test(lowerBlob)) {
    missing.push(
      "Ověřit aktuální dávkování a datum poslední kontroly",
    );
  }

  const fever =
    /horečk|teplota/i.test(lowerBlob) ||
    /39|40\s*°c/.test(lowerBlob);

  if (fever) {
    if (!/jak\s+dlouho|od\s+včera|dny|hodin/i.test(lowerBlob)) {
      missing.push("Jak dlouho horečka trvá");
    }
    if (!/39|40|teplota|°c/.test(lowerBlob)) {
      missing.push("Nejvyšší naměřená teplota");
    }
    if (!/pije|tekutin|moč/i.test(lowerBlob)) {
      missing.push("Příjem tekutin a močení");
    }
    if (!/váha|kg|kilogram/i.test(lowerBlob)) {
      missing.push("Váha dítěte/pacienta (pro dávkování léků)");
    }
  }

  if (missing.length === 0 && request.hasUnreadMessage) {
    missing.push("Ověřit, zda pacient nečeká na doplnění od ordinace");
  }

  return missing;
}