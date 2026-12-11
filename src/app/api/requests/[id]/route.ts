import { NextResponse } from "next/server";
import { getApplication } from "@/composition/create-application";
import { isAuthenticated } from "@/lib/auth/session";

type Params = { params: Promise<{ id: string }> };

export async function GET(_request: Request, { params }: Params) {
  if (!(await isAuthenticated())) {
    return NextResponse.json({ error: "Neautorizováno" }, { status: 401 });
  }

  const { id } = await params;
  const app = getApplication();

  try {
    const [detail, messages, otherRequests, tags] = await Promise.all([
      app.medevio.getRequestDetail(id),
      app.medevio.listMessages(id),
      app.medevio.listOtherPatientRequests(id),
      app.medevio.listTags(),
    ]);

    const { analysis, source } = await app.triageAnalysis.analyze({
      request: detail,
      messages,
      tags,
    });

    return NextResponse.json({
      demo: app.medevio.mode === "demo",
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
    const updated = await getApplication().medevio.patchRequest(id, body);
    return NextResponse.json({ request: updated });
  } catch {
    return NextResponse.json({ error: "Nepodařilo se upravit požadavek" }, { status: 400 });
  }
}