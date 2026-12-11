import type { ReplyContext } from "@/infrastructure/analysis/heuristic/reply-context";
import type { ReplyTemplate } from "@/infrastructure/analysis/heuristic/reply-template";
import { adultFeverTemplate } from "@/infrastructure/analysis/heuristic/templates/adult-fever-template";
import { chestPainTemplate } from "@/infrastructure/analysis/heuristic/templates/chest-pain-template";
import { childFeverTemplate } from "@/infrastructure/analysis/heuristic/templates/child-fever-template";
import { genericFallbackTemplate } from "@/infrastructure/analysis/heuristic/templates/generic-fallback-template";
import { prescriptionTemplate } from "@/infrastructure/analysis/heuristic/templates/prescription-template";
import { rashTemplate } from "@/infrastructure/analysis/heuristic/templates/rash-template";
import { sickLeaveTemplate } from "@/infrastructure/analysis/heuristic/templates/sick-leave-template";
import { vomitingTemplate } from "@/infrastructure/analysis/heuristic/templates/vomiting-template";

/** Higher priority first; generic fallback must stay last. */
export const REPLY_TEMPLATE_REGISTRY: ReplyTemplate[] = [
  chestPainTemplate,
  childFeverTemplate,
  adultFeverTemplate,
  vomitingTemplate,
  rashTemplate,
  prescriptionTemplate,
  sickLeaveTemplate,
  genericFallbackTemplate,
];

export function selectReplyTemplate(ctx: ReplyContext): ReplyTemplate {
  return (
    REPLY_TEMPLATE_REGISTRY.find((template) => template.matches(ctx)) ??
    genericFallbackTemplate
  );
}

export function renderSuggestedReply(ctx: ReplyContext): string {
  return selectReplyTemplate(ctx).render(ctx);
}