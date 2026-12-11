import { headers } from "next/headers";
import { NextResponse } from "next/server";
import { isAuthenticated } from "@/lib/auth/session";
import { medevioService } from "@/lib/medevio/service";

export async function GET() {
  await headers();
  if (!(await isAuthenticated())) {
    return NextResponse.json({ error: "Neautorizováno" }, { status: 401 });
  }
  const tags = await medevioService.listTags();
  return NextResponse.json({ tags });
}