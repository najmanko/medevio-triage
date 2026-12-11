import { headers } from "next/headers";
import { NextResponse } from "next/server";
import { isAuthenticated } from "@/lib/auth/session";
import { medevioService } from "@/lib/medevio/service";

type Params = { params: Promise<{ id: string }> };

export async function PUT(_request: Request, { params }: Params) {
  await headers();
  if (!(await isAuthenticated())) {
    return NextResponse.json({ error: "Neautorizováno" }, { status: 401 });
  }

  const { id } = await params;

  try {
    const result = await medevioService.resolveRequest(id);
    return NextResponse.json(result);
  } catch {
    return NextResponse.json({ error: "Vyřešení se nezdařilo" }, { status: 400 });
  }
}