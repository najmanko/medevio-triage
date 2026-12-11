import { NextResponse } from "next/server";
import { getApplication } from "@/composition/create-application";
import { isAuthenticated } from "@/lib/auth/session";

export async function GET() {
  if (!(await isAuthenticated())) {
    return NextResponse.json({ error: "Neautorizováno" }, { status: 401 });
  }
  const tags = await getApplication().medevio.listTags();
  return NextResponse.json({ tags });
}