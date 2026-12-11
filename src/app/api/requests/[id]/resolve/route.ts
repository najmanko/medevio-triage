import { NextResponse } from "next/server";
import { getApplication } from "@/composition/create-application";
import { isAuthenticated } from "@/lib/auth/session";

type Params = { params: Promise<{ id: string }> };

export async function PUT(_request: Request, { params }: Params) {
  if (!(await isAuthenticated())) {
    return NextResponse.json({ error: "Neautorizováno" }, { status: 401 });
  }

  const { id } = await params;

  try {
    const result = await getApplication().medevio.resolveRequest(id);
    return NextResponse.json(result);
  } catch {
    return NextResponse.json({ error: "Vyřešení se nezdařilo" }, { status: 400 });
  }
}