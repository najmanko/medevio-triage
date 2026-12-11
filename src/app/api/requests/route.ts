import { headers } from "next/headers";
import { NextResponse } from "next/server";
import { quickListUrgency } from "@/lib/ai/heuristic";
import { isAuthenticated } from "@/lib/auth/session";
import { medevioService } from "@/lib/medevio/service";
import { sortRequestsByUrgency } from "@/lib/triage/sort";

export async function GET() {
  await headers();
  if (!(await isAuthenticated())) {
    return NextResponse.json({ error: "Neautorizováno" }, { status: 401 });
  }

  const rows = await medevioService.searchActiveRequests();
  const enriched = rows.map((row) => ({
    ...row,
    triage: quickListUrgency(row),
  }));
  const sorted = sortRequestsByUrgency(enriched);

  return NextResponse.json({
    demo: medevioService.isDemo(),
    requests: sorted,
  });
}