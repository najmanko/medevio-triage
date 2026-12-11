import {
  openingSalutation,
  type ReplyContext,
} from "@/infrastructure/analysis/heuristic/reply-context";
import type { ReplyTemplate } from "@/infrastructure/analysis/heuristic/reply-template";

export const sickLeaveTemplate: ReplyTemplate = {
  id: "sick-leave",
  matches(ctx) {
    return /neschopen|pracovní\s+neschopnost|neschopenk/i.test(
      ctx.textBlob + ctx.request.title,
    );
  },
  render(ctx) {
    return `${openingSalutation(ctx)} žádost o pracovní neschopnost předáme ošetřujícímu lékaři. Pokud budeme potřebovat doplnit údaje (od kdy, zaměstnavatel, diagnóza dle vašeho vnímání), ozveme se v chatu. S pozdravem, tým kliniky`;
  },
};