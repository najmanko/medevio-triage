import type { ReplyContext } from "@/infrastructure/analysis/heuristic/reply-context";

export interface ReplyTemplate {
  readonly id: string;
  matches(ctx: ReplyContext): boolean;
  render(ctx: ReplyContext): string;
}