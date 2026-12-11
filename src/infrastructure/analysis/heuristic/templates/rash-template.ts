import {
  openingSalutation,
  type ReplyContext,
} from "@/infrastructure/analysis/heuristic/reply-context";
import type { ReplyTemplate } from "@/infrastructure/analysis/heuristic/reply-template";

export const rashTemplate: ReplyTemplate = {
  id: "rash-photo",
  matches(ctx) {
    return /vyrážk|vyrask|foto|fotografi|kožní\s+změn/i.test(ctx.lowerBlob);
  },
  render(ctx) {
    return `${openingSalutation(ctx)} děkujeme za zprávu. U kožních změn a vyrážky je důležité sledovat šíření, teplotu a celkový stav. Pokud máte fotografii v příloze, ověříme ji — případně nahrajte ostřejší snímek za denního světla.

Vyhledejte 155 nebo pohotovost při dušnosti, otoku obličeje, křečích nebo vyrážce, která po zmáčknutí nebledne.

Napište prosím, od kdy vyrážka trvá, zda svědí, kde se nachází a zda byla přítomna horečka. Lékař posoudí vhodný další postup a ozve se v chatu. Tým kliniky`;
  },
};