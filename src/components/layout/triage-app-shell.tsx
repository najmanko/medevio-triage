import { ClipboardList } from "lucide-react";
import type { ReactNode } from "react";
import { DataModeBadge } from "@/components/triage/data-mode-badge";
import { Button } from "@/components/ui/button";

type TriageAppShellProps = {
  demo: boolean;
  onRefresh?: () => void;
  headerActions?: ReactNode;
  children: ReactNode;
};

export function TriageAppShell({
  demo,
  onRefresh,
  headerActions,
  children,
}: TriageAppShellProps) {
  return (
    <div className="flex min-h-screen flex-col bg-background text-foreground">
      <header className="border-b border-border bg-card shadow-[var(--medevio-shadow-header)]">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3">
          <div className="flex items-center gap-3">
            <AppIcon />
            <div>
              <h1 className="font-heading text-lg font-semibold tracking-tight text-foreground">
                Triage
              </h1>
              <p className="text-sm text-muted-foreground">
                AI fronta pacientských požadavků pro ordinaci
              </p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {headerActions}
            <DataModeBadge demo={demo} />
            {onRefresh ? (
              <Button variant="outline" size="sm" onClick={onRefresh}>
                Obnovit
              </Button>
            ) : null}
          </div>
        </div>
      </header>
      {children}
    </div>
  );
}

function AppIcon() {
  return (
    <div
      className="flex size-10 shrink-0 items-center justify-center rounded-[var(--medevio-radius-button)] bg-[var(--medevio-surface-teal)] text-primary"
      aria-hidden
    >
      <ClipboardList className="size-5" strokeWidth={2} />
    </div>
  );
}