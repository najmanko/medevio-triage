import type { MedevioPatient } from "@/domain/models/patient-request";

export type FormalTitle = "paní" | "pane";

export interface SalutationContext {
  patient: MedevioPatient;
  /** Request is about a child; message may go to a parent. */
  isChildCase: boolean;
}

export class SalutationService {
  buildOpening(ctx: SalutationContext): string {
    if (ctx.isChildCase && !this.isLikelyParentAccount(ctx.patient)) {
      return "Dobrý den,";
    }
    const title = this.resolveFormalTitle(ctx.patient);
    return `Dobrý den, ${title} ${ctx.patient.surname},`;
  }

  /** Adult (or unknown-age) account holder is treated as the reachable parent/guardian. */
  isLikelyParentAccount(patient: MedevioPatient): boolean {
    const age = this.yearsFromDob(patient.dob);
    if (age != null && age < 18) return false;
    return true;
  }

  resolveFormalTitle(patient: MedevioPatient): FormalTitle {
    const gender = this.normalizeGender(patient.gender);
    if (gender === "female") return "paní";
    if (gender === "male") return "pane";
    return this.inferTitleFromSurname(patient.surname);
  }

  inferTitleFromSurname(surname: string): FormalTitle {
    const trimmed = surname.trim();
    if (/(ová|á)$/iu.test(trimmed)) return "paní";
    return "pane";
  }

  normalizeGender(
    gender?: string | null,
  ): "female" | "male" | null {
    if (!gender) return null;
    const upper = gender.trim().toUpperCase();
    if (
      upper === "FEMALE" ||
      upper === "F" ||
      upper === "WOMAN" ||
      upper === "ŽENA" ||
      upper === "ZENA"
    ) {
      return "female";
    }
    if (
      upper === "MALE" ||
      upper === "M" ||
      upper === "MAN" ||
      upper === "MUŽ" ||
      upper === "MUZ"
    ) {
      return "male";
    }
    return null;
  }

  private yearsFromDob(dob: string | null): number | null {
    if (!dob) return null;
    const born = new Date(dob);
    if (Number.isNaN(born.getTime())) return null;
    const now = new Date();
    let age = now.getFullYear() - born.getFullYear();
    const monthDelta = now.getMonth() - born.getMonth();
    if (monthDelta < 0 || (monthDelta === 0 && now.getDate() < born.getDate())) {
      age -= 1;
    }
    return age;
  }
}

export const salutationService = new SalutationService();