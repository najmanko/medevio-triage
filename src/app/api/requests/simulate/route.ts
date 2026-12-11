import { NextResponse } from "next/server";
import {
  DemoSimulationNotAvailableError,
} from "@/application/use-cases/simulate-patient-request.use-case";
import { getApplication } from "@/composition/create-application";
import { simulatePatientRequestSchema } from "@/domain/demo/simulate-patient-request-schema";
import { isAuthenticated } from "@/lib/auth/session";

export async function POST(request: Request) {
  if (!(await isAuthenticated())) {
    return NextResponse.json({ error: "Neautorizováno" }, { status: 401 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Neplatný JSON" }, { status: 400 });
  }

  const parsed = simulatePatientRequestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: "Neplatná data simulace",
        details: parsed.error.flatten().fieldErrors,
      },
      { status: 400 },
    );
  }

  const app = getApplication();
  if (!app.requestQueue.isDemo()) {
    return NextResponse.json(
      { error: "Simulace je dostupná pouze v demo režimu." },
      { status: 403 },
    );
  }

  try {
    const result = await app.simulatePatientRequest.execute(parsed.data);
    return NextResponse.json(result);
  } catch (error) {
    if (error instanceof DemoSimulationNotAvailableError) {
      return NextResponse.json({ error: error.message }, { status: 403 });
    }
    console.error(
      "[triage] simulate failed:",
      error instanceof Error ? error.message : error,
    );
    return NextResponse.json(
      { error: "Simulaci se nepodařilo vytvořit" },
      { status: 500 },
    );
  }
}