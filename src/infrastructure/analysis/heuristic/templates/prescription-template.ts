import {
  openingSalutation,
  type ReplyContext,
} from "@/infrastructure/analysis/heuristic/reply-context";
import type { ReplyTemplate } from "@/infrastructure/analysis/heuristic/reply-template";

export const prescriptionTemplate: ReplyTemplate = {
  id: "prescription",
  matches(ctx) {
    return /recept|e-recept|metformin|euthyrox|lék(y)?\s+na\s+recept/i.test(
      ctx.textBlob + ctx.request.userECRF.name,
    );
  },
  render(ctx) {
    return `${openingSalutation(ctx)} děkujeme za žádost o recept. Ověříme dokumentaci a e-recept vám zašleme v aplikaci, jakmile bude vystaven. Mějte prosím připravené aktuální dávkování a název léku. S pozdravem, tým kliniky`;
  },
};