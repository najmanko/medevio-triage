import { NextResponse } from "next/server";
import { medevioService } from "@/lib/medevio/service";

export async function GET() {
  const health = await medevioService.healthCheck();
  return NextResponse.json({
    ok: health.ok,
    mode: health.mode,
    demo: medevioService.isDemo(),
    user: health.user,
  });
}