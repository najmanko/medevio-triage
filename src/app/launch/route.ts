import { NextResponse } from "next/server";

export async function GET(request: Request) {
  const url = new URL(request.url);
  const patientRequestId = url.searchParams.get("patientRequestId");
  const target = new URL("/", url.origin);
  if (patientRequestId) {
    target.searchParams.set("request", patientRequestId);
  }
  return NextResponse.redirect(target);
}