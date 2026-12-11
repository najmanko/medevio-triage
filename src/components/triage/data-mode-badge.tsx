import { Badge } from "@/components/ui/badge";

export function DataModeBadge({ demo }: { demo: boolean }) {
  return (
    <Badge
      variant={demo ? "secondary" : "default"}
      className={
        demo
          ? "font-normal"
          : "border-transparent bg-primary font-normal text-primary-foreground hover:bg-primary"
      }
    >
      {demo ? "Demo data" : "Živá data kliniky"}
    </Badge>
  );
}