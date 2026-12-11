import { NextResponse } from "next/server";
import { isAuthenticated } from "@/lib/auth/session";
import { medevioService } from "@/lib/medevio/service";

export async function GET() {
  if (!(await isAuthenticated())) {
    return NextResponse.json({ error: "Neautorizováno" }, { status: 401 });
  }
  const tags = await medevioService.listTags();
  return NextResponse.json({ tags });
}