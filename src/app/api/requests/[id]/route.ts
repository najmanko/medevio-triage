import { headers } from "next/headers";
import { NextResponse } from "next/server";
import { analyzePatientRequest } from "@/lib/ai/analyze";
import { isAuthenticated } from "@/lib/auth/session";
import { medevioService } from "@/lib/medevio/service";

type Params = { params: Promise<{ id: string }> };

export async function GET(_request: Request, { params }: Params) {
  await headers();
  if (!(await isAuthenticated())) {
    return NextResponse.json({ error: "Neautorizováno" }, { status: 401 });
  }

  const { id } = await params;

  try {
    const [detail, messages, otherRequests, tags] = await Promise.all([
      medevioService.getRequestDetail(id),
      medevioService.listMessages(id),
      medevioService.listOtherPatientRequests(id),
      medevioService.listTags(),
    ]);

    const { analysis, source } = await analyzePatientRequest({
      request: { ...detail, questionnaire: detail.questionnaire },
      messages,
      tags,
    });

    return NextResponse.json({
      demo: medevioService.isDemo(),
      request: detail,
      messages,
      otherRequests,
      tags,
      analysis,
      analysisSource: source,
    });
  } catch {
    return NextResponse.json({ error: "Požadavek nenalezen" }, { status: 404 });
  }
}

export async function PATCH(request: Request, { params }: Params) {
  await headers();
  if (!(await isAuthenticated())) {
    return NextResponse.json({ error: "Neautorizováno" }, { status: 401 });
  }

  const { id } = await params;
  const body = (await request.json()) as {
    addTagIds?: string[];
    removeTagIds?: string[];
    userNote?: string | null;
  };

  try {
    const updated = await medevioService.patchRequest(id, body);
    return NextResponse.json({ request: updated });
  } catch {
    return NextResponse.json({ error: "Nepodařilo se upravit požadavek" }, { status: 400 });
  }
}