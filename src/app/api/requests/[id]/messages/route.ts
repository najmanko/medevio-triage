import { randomUUID } from "crypto";
import { NextResponse } from "next/server";
import { getApplication } from "@/composition/create-application";
import { isAuthenticated } from "@/lib/auth/session";

type Params = { params: Promise<{ id: string }> };

export async function POST(request: Request, { params }: Params) {
  if (!(await isAuthenticated())) {
    return NextResponse.json({ error: "Neautorizováno" }, { status: 401 });
  }

  const { id } = await params;
  const body = (await request.json()) as {
    text?: string;
    clientMessageId?: string;
  };

  if (!body.text?.trim()) {
    return NextResponse.json({ error: "Text zprávy je povinný" }, { status: 400 });
  }

  try {
    const messages = await getApplication().medevio.sendMessage(
      id,
      body.text.trim(),
      body.clientMessageId ?? randomUUID(),
    );
    return NextResponse.json({ messages }, { status: 201 });
  } catch {
    return NextResponse.json({ error: "Odeslání se nezdařilo" }, { status: 400 });
  }
}