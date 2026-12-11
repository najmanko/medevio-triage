import { Badge } from "@/components/ui/badge";
import {
  URGENCY_LABELS_CS,
  type UrgencyBucket,
} from "@/lib/ai/triage-schema";
import { cn } from "@/lib/utils";

const STYLES: Record<UrgencyBucket, string> = {
  urgent: "bg-red-600 text-white hover:bg-red-600",
  today: "bg-amber-500 text-white hover:bg-amber-500",
  routine: "bg-slate-600 text-white hover:bg-slate-600",
};

export function UrgencyBadge({ urgency }: { urgency: UrgencyBucket }) {
  return (
    <Badge className={cn("font-medium", STYLES[urgency])}>
      {URGENCY_LABELS_CS[urgency]}
    </Badge>
  );
}