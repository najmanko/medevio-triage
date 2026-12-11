import { NextResponse } from "next/server";
import { createEdgeSessionToken } from "@/lib/auth/edge-session";
import { SESSION_COOKIE } from "@/lib/auth/session";
import { getAppPassword } from "@/lib/config";

export async function POST(request: Request) {
  const password = getAppPassword();
  if (!password) {
    return NextResponse.json({ ok: true, openAccess: true });
  }

  const body = (await request.json()) as { password?: string };
  if (body.password !== password) {
    return NextResponse.json({ error: "Neplatné heslo" }, { status: 401 });
  }

  const token = await createEdgeSessionToken(password);
  const response = NextResponse.json({ ok: true });
  response.cookies.set(SESSION_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 7 * 24 * 60 * 60,
  });
  return response;
}