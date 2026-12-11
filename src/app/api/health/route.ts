import { NextResponse } from "next/server";
import { getApplication } from "@/composition/create-application";

export async function GET() {
  const app = getApplication();
  const health = await app.medevio.healthCheck();
  return NextResponse.json({
    ok: health.ok,
    mode: health.mode,
    demo: health.mode === "demo",
    user: health.user,
  });
}