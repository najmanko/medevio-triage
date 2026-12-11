import { NextResponse } from "next/server";
import { isAuthenticated } from "@/lib/auth/session";
import { getApplication } from "@/composition/create-application";

export async function GET() {
  if (!(await isAuthenticated())) {
    return NextResponse.json({ error: "Neautorizováno" }, { status: 401 });
  }

  const app = getApplication();
  const requests = await app.requestQueue.listPrioritized();

  return NextResponse.json({
    demo: app.requestQueue.isDemo(),
    requests,
  });
}