import { Badge } from "@/components/ui/badge";
import {
  URGENCY_LABELS_CS,
  type UrgencyBucket,
} from "@/lib/ai/triage-schema";
import { cn } from "@/lib/utils";

const STYLES: Record<UrgencyBucket, string> = {
  urgent:
    "bg-urgency-urgent text-urgency-urgent-foreground hover:bg-urgency-urgent",
  today:
    "bg-urgency-today text-urgency-today-foreground hover:bg-urgency-today",
  routine:
    "bg-urgency-routine text-urgency-routine-foreground hover:bg-urgency-routine",
};

export function UrgencyBadge({ urgency }: { urgency: UrgencyBucket }) {
  return (
    <Badge className={cn("font-medium", STYLES[urgency])}>
      {URGENCY_LABELS_CS[urgency]}
    </Badge>
  );
}