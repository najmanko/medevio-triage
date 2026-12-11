import { Suspense } from "react";
import { TriageWorkspace } from "@/components/triage/triage-workspace";

type HomeProps = {
  searchParams: Promise<{ request?: string }>;
};

async function HomeContent({ searchParams }: HomeProps) {
  const params = await searchParams;
  return <TriageWorkspace initialRequestId={params.request} />;
}

export default function Home(props: HomeProps) {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center text-sm text-muted-foreground">
          Načítání Triage…
        </div>
      }
    >
      <HomeContent searchParams={props.searchParams} />
    </Suspense>
  );
}