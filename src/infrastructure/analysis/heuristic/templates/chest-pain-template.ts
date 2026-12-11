import {
  openingSalutation,
  type ReplyContext,
} from "@/infrastructure/analysis/heuristic/reply-context";
import type { ReplyTemplate } from "@/infrastructure/analysis/heuristic/reply-template";

export const chestPainTemplate: ReplyTemplate = {
  id: "chest-pain-dyspnea",
  matches(ctx) {
    return (
      ctx.urgency === "urgent" &&
      ctx.redFlags.some((f) => /hrudi|dušnost/i.test(f))
    );
  },
  render(ctx) {
    return `${openingSalutation(ctx)} děkujeme za zprávu. Při bolesti na hrudi a dušnosti nečekejte na chat – pokud příznaky přetrvávají, volejte 155 nebo jděte na nejbližší pohotovost. Současně vás co nejdříve kontaktuje lékař naší ordinace. Tým kliniky`;
  },
};