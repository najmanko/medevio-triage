import {
  openingSalutation,
  type ReplyContext,
} from "@/infrastructure/analysis/heuristic/reply-context";
import type { ReplyTemplate } from "@/infrastructure/analysis/heuristic/reply-template";

export const vomitingTemplate: ReplyTemplate = {
  id: "vomiting-diarrhea",
  matches(ctx) {
    return /zvracen|průjem|prujem|zvrac/i.test(ctx.lowerBlob);
  },
  render(ctx) {
    const subject = ctx.isChildCase ? "u dítěte" : "";
    return `${openingSalutation(ctx)} děkujeme za zprávu. Při zvracení a průjmu ${subject} je nejdůležitější doplnit tekutiny — podávejte často malé množství vody nebo rehydratačního roztoku vhodného pro věk. Držte lehkou dietu a sledujte známky dehydratace (málo močení, suché rty, propadlé oči).

Vyhledejte 155, pokud se objeví krev ve zvratcích či stolici, opakované zvracení bez příjmu tekutin, silná bolest břicha nebo výrazná slabost.

Prosím napište, od kdy obtíže trvají, kolikrát dnes zvracel/a a zda přijímá tekutiny. Lékař se ozve co nejdříve dnes. Tým kliniky`;
  },
};