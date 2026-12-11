import {
  openingSalutation,
  type ReplyContext,
} from "@/infrastructure/analysis/heuristic/reply-context";
import type { ReplyTemplate } from "@/infrastructure/analysis/heuristic/reply-template";

export const adultFeverTemplate: ReplyTemplate = {
  id: "adult-fever-respiratory",
  matches(ctx) {
    if (ctx.isChildCase) return false;
    return /horečk|teplota|nachlazen|chřipk|bolest\s+krku|kašel|respirační/i.test(
      ctx.lowerBlob,
    );
  },
  render(ctx) {
    return `${openingSalutation(ctx)} děkujeme za zprávu. Při horečce a příznacích infekce dbejte na dostatek tekutin, odpočinek a sledujte průběh horečky. Paracetamol nebo ibuprofen užijte podle příbalového letáku, nepřekračujte maximální dávky.

Vyhledejte neodkladnou pomoc (155), pokud máte dušnost, silnou bolest na hrudi, poruchy vědomí, silnou dehydrataci nebo rychle se zhoršující stav.

Napište prosím, jak dlouho horečka trvá, nejvyšší teplotu a zda užíváte nějaké léky. Lékař se vám dnes ozve v chatu. Tým kliniky`;
  },
};