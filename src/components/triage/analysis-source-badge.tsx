import type { AnalysisSourceId } from "@/application/ports/triage-analyzer.port";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

function resolveLabel(source: AnalysisSourceId): string {
  switch (source) {
    case "heuristic":
      return "Pravidla (záloha)";
    case "openai":
    case "anthropic":
    case "gateway":
      return "AI model";
  }
}

export function AnalysisSourceBadge({
  source,
  className,
}: {
  source: AnalysisSourceId;
  className?: string;
}) {
  const isHeuristic = source === "heuristic";
  return (
    <Badge
      variant="outline"
      className={cn(
        "font-normal",
        isHeuristic
          ? "border-muted-foreground/30 bg-muted text-muted-foreground"
          : "border-primary/30 bg-[var(--medevio-surface-teal)] text-primary",
        className,
      )}
    >
      {resolveLabel(source)}
    </Badge>
  );
}