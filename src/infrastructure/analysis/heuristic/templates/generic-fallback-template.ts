import {
  openingSalutation,
  type ReplyContext,
} from "@/infrastructure/analysis/heuristic/reply-context";
import type { ReplyTemplate } from "@/infrastructure/analysis/heuristic/reply-template";

export const genericFallbackTemplate: ReplyTemplate = {
  id: "generic-fallback",
  matches() {
    return true;
  },
  render(ctx) {
    return `${openingSalutation(ctx)} děkujeme za zprávu. Předáme ji ošetřujícímu lékaři, který se ozve co nejdříve během ordinační doby. Pokud se mezitím váš stav výrazně zhorší nebo máte akutní potíže (např. dušnost, silná bolest na hrudi), volejte 155. S pozdravem, tým kliniky`;
  },
};