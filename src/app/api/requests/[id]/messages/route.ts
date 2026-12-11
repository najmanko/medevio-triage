import { randomUUID } from "crypto";
import { headers } from "next/headers";
import { NextResponse } from "next/server";
import { isAuthenticated } from "@/lib/auth/session";
import { medevioService } from "@/lib/medevio/service";

type Params = { params: Promise<{ id: string }> };

export async function POST(request: Request, { params }: Params) {
  await headers();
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
    const messages = await medevioService.sendMessage(
      id,
      body.text.trim(),
      body.clientMessageId ?? randomUUID(),
    );
    return NextResponse.json({ messages }, { status: 201 });
  } catch {
    return NextResponse.json({ error: "Odeslání se nezdařilo" }, { status: 400 });
  }
}