import {
  openingSalutation,
  type ReplyContext,
} from "@/infrastructure/analysis/heuristic/reply-context";
import type { ReplyTemplate } from "@/infrastructure/analysis/heuristic/reply-template";

function hasFeverSignal(lower: string): boolean {
  return /horečk|teplota|39|40\s*°c/i.test(lower);
}

export const childFeverTemplate: ReplyTemplate = {
  id: "child-fever",
  matches(ctx) {
    return ctx.isChildCase && hasFeverSignal(ctx.lowerBlob);
  },
  render(ctx) {
    const open = openingSalutation(ctx);
    return `${open} děkujeme za zprávu o horečce u vašeho dítěte. Zatím není nutné hned jet na pohotovost, pokud dítě pije, reaguje na vás a nemá varovné příznaky níže — lékař se k vám dnes ozve v chatu a případně domluví návštěvu.

Co můžete udělat doma teď:
• zajistit dostatek tekutin (častěji po malých doušcích),
• klid, lehké oblečení a přiměřeně větrat pokoj,
• při nepříjemném horku lék na snížení horečky určený pro děti (paracetamol nebo ibuprofen) — dávkovat vždy podle váhy dítěte a příbalového letáku, nepřekračovat dávkování.

Okamžitě volejte 155 nebo jeďte na lékařskou pohotovost, pokud se objeví: potíže s dýcháním, ztížené polykání nebo neschopnost pít, výrazná apatie nebo obtížně probuditelné dítě, křeče, vyrážka, která po zmáčknutí nebledne, ztuhlá šíje, málo močení, nebo horečka, která nereaguje na léky proti horečce.

Prosím napište nám ještě: jak dlouho horečka trvá, nejvyšší naměřenou teplotu, zda dítě pije a močí, váhu dítěte a jaké další příznaky pozorujete.

Vaši situaci předáme ošetřujícímu lékaři, který se ozve co nejdříve během dnešní ordinační doby. Tým kliniky`;
  },
};