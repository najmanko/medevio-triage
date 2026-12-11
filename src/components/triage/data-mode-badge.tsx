import { Badge } from "@/components/ui/badge";

export function DataModeBadge({ demo }: { demo: boolean }) {
  return (
    <Badge variant={demo ? "secondary" : "default"} className="font-normal">
      {demo ? "Demo data" : "Živá data kliniky"}
    </Badge>
  );
}