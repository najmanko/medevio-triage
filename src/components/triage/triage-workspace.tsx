"use client";

import { AlertTriangle, Bot, CheckCircle2, Loader2, Send } from "lucide-react";
import { useCallback, useEffect, useMemo, useState } from "react";
import type { SimulatePatientRequestResult } from "@/application/use-cases/simulate-patient-request.use-case";
import { sortRequestsByUrgency } from "@/application/services/request-sorting";
import { TriageAppShell } from "@/components/layout/triage-app-shell";
import { SimulatePatientRequestDialog } from "@/components/triage/simulate-patient-request-dialog";
import { AnalysisSourceBadge } from "@/components/triage/analysis-source-badge";
import { UrgencyBadge } from "@/components/triage/urgency-badge";
import type { AnalysisSourceId } from "@/application/ports/triage-analyzer.port";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Textarea } from "@/components/ui/textarea";
import type { TriageAnalysis } from "@/lib/ai/triage-schema";
import type {
  MedevioTag,
  PatientRequestListItem,
  PatientRequestMessage,
} from "@/lib/medevio/types";
import { formatAnswerValue, formatRelativeCs, patientAgeFromDob } from "@/lib/format";
import type { RequestWithUrgency } from "@/lib/triage/sort";
import { cn } from "@/lib/utils";

type DetailResponse = {
  demo: boolean;
  request: PatientRequestListItem & {
    questionnaire?: { label: string; value: string | { label: string; value: string } }[];
  };
  messages: PatientRequestMessage[];
  otherRequests: PatientRequestListItem[];
  tags: MedevioTag[];
  analysis: TriageAnalysis;
  analysisSource: AnalysisSourceId;
};

export function TriageWorkspace({ initialRequestId }: { initialRequestId?: string }) {
  const [demo, setDemo] = useState(true);
  const [requests, setRequests] = useState<RequestWithUrgency[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(initialRequestId ?? null);
  const [detail, setDetail] = useState<DetailResponse | null>(null);
  const [reply, setReply] = useState("");
  const [loadingList, setLoadingList] = useState(true);
  const [loadingDetail, setLoadingDetail] = useState(false);
  const [actionBusy, setActionBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadList = useCallback(async () => {
    setLoadingList(true);
    setError(null);
    try {
      const res = await fetch("/api/requests");
      if (!res.ok) throw new Error("Nepodařilo se načíst frontu");
      const data = (await res.json()) as { requests: RequestWithUrgency[]; demo: boolean };
      setRequests(data.requests);
      setDemo(data.demo);
      setSelectedId((prev) => {
        if (prev && data.requests.some((r) => r.id === prev)) return prev;
        return data.requests[0]?.id ?? null;
      });
    } catch (e) {
      setError(e instanceof Error ? e.message : "Chyba");
    } finally {
      setLoadingList(false);
    }
  }, []);

  const loadDetail = useCallback(async (id: string) => {
    setLoadingDetail(true);
    setError(null);
    try {
      const res = await fetch(`/api/requests/${id}`);
      if (!res.ok) throw new Error("Detail požadavku není dostupný");
      const data = (await res.json()) as DetailResponse;
      setDetail(data);
      setReply(data.analysis.suggestedReplyCs);
      setDemo(data.demo);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Chyba");
      setDetail(null);
    } finally {
      setLoadingDetail(false);
    }
  }, []);

  useEffect(() => {
    void loadList();
  }, [loadList]);

  useEffect(() => {
    if (selectedId) void loadDetail(selectedId);
  }, [selectedId, loadDetail]);

  const selectedTagIds = useMemo(
    () => new Set(detail?.request.tags.map((t) => t.id) ?? []),
    [detail],
  );

  async function sendReply() {
    if (!selectedId || !reply.trim()) return;
    setActionBusy(true);
    setError(null);
    try {
      const res = await fetch(`/api/requests/${selectedId}/messages`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          text: reply.trim(),
          clientMessageId: createClientMessageId(),
        }),
      });
      if (!res.ok) throw new Error("Odeslání zprávy selhalo");
      await Promise.all([loadList(), loadDetail(selectedId)]);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Chyba");
    } finally {
      setActionBusy(false);
    }
  }

  async function toggleTag(tagId: string, checked: boolean) {
    if (!selectedId) return;
    setActionBusy(true);
    try {
      const body = checked
        ? { addTagIds: [tagId] }
        : { removeTagIds: [tagId] };
      const res = await fetch(`/api/requests/${selectedId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      if (!res.ok) throw new Error("Úprava štítků selhala");
      await Promise.all([loadList(), loadDetail(selectedId)]);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Chyba");
    } finally {
      setActionBusy(false);
    }
  }

  const applySimulationResult = useCallback(
    (result: SimulatePatientRequestResult) => {
      setDemo(true);
      setRequests((prev) =>
        sortRequestsByUrgency([
          result.request,
          ...prev.filter((r) => r.id !== result.request.id),
        ]),
      );
      setSelectedId(result.request.id);
      setDetail({
        demo: true,
        request: result.detailRequest,
        messages: result.messages,
        otherRequests: result.otherRequests,
        tags: result.tags,
        analysis: result.analysis,
        analysisSource: result.analysisSource,
      });
      setReply(result.analysis.suggestedReplyCs);
      setError(null);
    },
    [],
  );

  async function resolveRequest() {
    if (!selectedId) return;
    setActionBusy(true);
    try {
      const res = await fetch(`/api/requests/${selectedId}/resolve`, {
        method: "PUT",
      });
      if (!res.ok) throw new Error("Vyřešení požadavku selhalo");
      await loadList();
      setDetail(null);
      setSelectedId(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Chyba");
    } finally {
      setActionBusy(false);
    }
  }

  return (
  <TriageAppShell
      demo={demo}
      onRefresh={() => void loadList()}
      headerActions={
        demo ? (
          <SimulatePatientRequestDialog onSimulated={applySimulationResult} />
        ) : null
      }
    >
      {error && (
        <div className="mx-auto w-full max-w-7xl px-4 pt-3">
          <Alert variant="destructive">
            <AlertTitle>Chyba</AlertTitle>
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        </div>
      )}

      <main className="mx-auto grid w-full max-w-7xl flex-1 grid-cols-1 gap-4 p-4 lg:grid-cols-[min(100%,380px)_1fr]">
        <Card className="overflow-hidden">
          <CardHeader className="pb-2">
            <CardTitle className="text-base">Aktivní požadavky</CardTitle>
            <p className="text-xs text-muted-foreground">
              Seřazeno podle naléhavosti (AI / heuristika)
            </p>
          </CardHeader>
          <CardContent className="p-0">
            {loadingList ? (
              <div className="flex items-center gap-2 p-4 text-sm text-muted-foreground">
                <Loader2 className="size-4 animate-spin" /> Načítání…
              </div>
            ) : (
              <ScrollArea className="h-[calc(100vh-12rem)]">
                <ul className="divide-y">
                  {requests.map((item) => (
                    <li key={item.id}>
                      <button
                        type="button"
                        onClick={() => setSelectedId(item.id)}
                        className="medevio-queue-item"
                        data-selected={selectedId === item.id ? "true" : "false"}
                      >
                        <div className="mb-1 flex items-center justify-between gap-2">
                          <UrgencyBadge urgency={item.triage.urgency} />
                          {item.hasUnreadMessage && (
                            <Badge
                              variant="outline"
                              className="border-primary bg-card text-primary"
                            >
                              Nepřečteno
                            </Badge>
                          )}
                        </div>
                        <p className="line-clamp-1 text-sm font-medium">{item.title}</p>
                        <p className="line-clamp-2 text-xs text-muted-foreground">
                          {item.triage.oneLineSummary}
                        </p>
                        <div className="mt-2 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                          <span>
                            {item.patient.name} {item.patient.surname}
                          </span>
                          <span>·</span>
                          <span>{item.userECRF.name}</span>
                          <span>·</span>
                          <span>{formatRelativeCs(item.createdAt)}</span>
                        </div>
                        {item.tags.length > 0 && (
                          <div className="mt-2 flex flex-wrap gap-1">
                            {item.tags.map((tag) => (
                              <Badge
                                key={tag.id}
                                variant="secondary"
                                className="text-[10px] font-normal"
                              >
                                {tag.name}
                              </Badge>
                            ))}
                          </div>
                        )}
                      </button>
                    </li>
                  ))}
                </ul>
              </ScrollArea>
            )}
          </CardContent>
        </Card>

        <div className="space-y-4">
          {!selectedId || loadingDetail ? (
            <Card>
              <CardContent className="flex items-center gap-2 p-8 text-muted-foreground">
                <Loader2 className="size-4 animate-spin" />
                {selectedId ? "Načítám detail požadavku…" : "Vyberte požadavek ze seznamu"}
              </CardContent>
            </Card>
          ) : detail ? (
            <>
              <Card>
                <CardHeader>
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <CardTitle className="text-lg">{detail.request.title}</CardTitle>
                      <p className="text-sm text-muted-foreground">
                        {detail.request.userECRF.name} · {detail.request.patient.name}{" "}
                        {detail.request.patient.surname}
                        {patientAgeFromDob(detail.request.patient.dob) != null && (
                          <> · {patientAgeFromDob(detail.request.patient.dob)} let</>
                        )}
                      </p>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <Button
                        variant="outline"
                        disabled={actionBusy}
                        onClick={() => void resolveRequest()}
                      >
                        <CheckCircle2 className="mr-1 size-4" />
                        Vyřešit požadavek
                      </Button>
                    </div>
                  </div>
                </CardHeader>
                <CardContent className="grid gap-6 lg:grid-cols-2">
                  <section>
                    <h3 className="mb-2 text-sm font-semibold">Dotazník</h3>
                    <dl className="space-y-2 text-sm">
                      {(detail.request.questionnaire ?? []).map((row) => (
                        <div key={row.label} className="medevio-inset-panel px-3 py-2">
                          <dt className="text-xs text-muted-foreground">{row.label}</dt>
                          <dd>{formatAnswerValue(row.value)}</dd>
                        </div>
                      ))}
                      {(!detail.request.questionnaire ||
                        detail.request.questionnaire.length === 0) && (
                        <p className="text-sm text-muted-foreground">Bez položek dotazníku</p>
                      )}
                    </dl>
                  </section>
                  <section>
                    <h3 className="mb-2 text-sm font-semibold">Konverzace</h3>
                    <ScrollArea className="medevio-inset-panel h-64 p-3">
                      <MessageThread messages={detail.messages} />
                    </ScrollArea>
                  </section>
                </CardContent>
              </Card>

              <div className="grid gap-4 lg:grid-cols-2">
                <Card>
                  <CardHeader className="pb-2">
                    <CardTitle className="flex flex-wrap items-center gap-2 text-base">
                      <Bot className="size-4" /> AI panel
                      <AnalysisSourceBadge source={detail.analysisSource} />
                    </CardTitle>
                    <p className="text-xs text-muted-foreground">
                      AI pouze doporučuje — nic neodesílá samo
                    </p>
                  </CardHeader>
                  <CardContent className="space-y-3 text-sm">
                    <div className="flex items-center gap-2">
                      <UrgencyBadge urgency={detail.analysis.urgency} />
                      <span className="text-muted-foreground">{detail.analysis.categoryLabel}</span>
                    </div>
                    <p>{detail.analysis.oneLineSummary}</p>
                    {detail.analysis.redFlags.length > 0 && (
                      <Alert>
                        <AlertTriangle className="size-4" />
                        <AlertTitle>Varovné příznaky</AlertTitle>
                        <AlertDescription>
                          <ul className="list-disc pl-4">
                            {detail.analysis.redFlags.map((f) => (
                              <li key={f}>{f}</li>
                            ))}
                          </ul>
                        </AlertDescription>
                      </Alert>
                    )}
                    {detail.analysis.missingInformation.length > 0 && (
                      <div>
                        <p className="mb-1 font-medium">Doplnit u pacienta</p>
                        <ul className="list-disc pl-4 text-muted-foreground">
                          {detail.analysis.missingInformation.map((m) => (
                            <li key={m}>{m}</li>
                          ))}
                        </ul>
                      </div>
                    )}
                    {detail.analysis.suggestedTagNames.length > 0 && (
                      <div className="flex flex-wrap gap-1">
                        {detail.analysis.suggestedTagNames.map((t) => (
                          <Badge key={t} variant="outline">
                            {t}
                          </Badge>
                        ))}
                      </div>
                    )}
                    <p className="text-xs text-muted-foreground">
                      {detail.analysis.reasoningNote}
                    </p>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader className="pb-2">
                    <CardTitle className="text-base">Odpověď pacientovi</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    <Alert>
                      <AlertTitle>Člověk v procesu</AlertTitle>
                      <AlertDescription>
                        Zkontrolujte a upravte text. Odeslání proběhne až po vašem kliknutí —
                        systém nikdy neposílá automaticky.
                      </AlertDescription>
                    </Alert>
                    <Textarea
                      value={reply}
                      onChange={(e) => setReply(e.target.value)}
                      rows={8}
                      className="min-h-40"
                    />
                    <Button
                      size="lg"
                      className="h-11 w-full text-base"
                      disabled={actionBusy || !reply.trim()}
                      onClick={() => void sendReply()}
                    >
                      <Send className="mr-2 size-4" />
                      Odeslat pacientovi
                    </Button>
                  </CardContent>
                </Card>
              </div>

              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="text-base">Štítky a související požadavky</CardTitle>
                </CardHeader>
                <CardContent className="grid gap-4 lg:grid-cols-2">
                  <div className="space-y-2">
                    {detail.tags.map((tag) => (
                      <label
                        key={tag.id}
                        className="medevio-inset-panel flex items-center gap-2 px-3 py-2 text-sm"
                      >
                        <Checkbox
                          checked={selectedTagIds.has(tag.id)}
                          onCheckedChange={(v) => void toggleTag(tag.id, v === true)}
                          disabled={actionBusy}
                        />
                        <span>{tag.name}</span>
                      </label>
                    ))}
                  </div>
                  <div>
                    <p className="mb-2 text-sm font-medium">Další požadavky pacienta</p>
                    {detail.otherRequests.length === 0 ? (
                      <p className="text-sm text-muted-foreground">Žádné další aktivní</p>
                    ) : (
                      <ul className="space-y-2 text-sm">
                        {detail.otherRequests.map((r) => (
                          <li key={r.id}>
                            <button
                              type="button"
                              className="medevio-inset-panel w-full px-3 py-2 text-left transition-colors hover:bg-muted"
                              onClick={() => setSelectedId(r.id)}
                            >
                              <p className="font-medium">{r.title}</p>
                              <p className="text-xs text-muted-foreground">
                                {formatRelativeCs(r.createdAt)}
                              </p>
                            </button>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                </CardContent>
              </Card>
            </>
          ) : null}
        </div>
      </main>
    </TriageAppShell>
  );
}

function createClientMessageId() {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
    return crypto.randomUUID();
  }
  return `client-${Date.now()}`;
}

function MessageThread({ messages }: { messages: PatientRequestMessage[] }) {
  if (messages.length === 0) {
    return <p className="text-sm text-muted-foreground">Zatím žádné zprávy</p>;
  }
  return (
    <div className="space-y-3">
      {messages.map((m) => (
        <div
          key={m.id}
          className={cn(
            "max-w-[92%] rounded-[var(--medevio-radius-input)] px-3 py-2 text-sm",
            m.senderType === "PATIENT"
              ? "medevio-message-patient"
              : "medevio-message-staff ml-auto",
          )}
        >
          <p className="mb-1 text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
            {m.senderType === "PATIENT" ? "Pacient" : "Ordinace"}
            <span className="ml-2 font-normal normal-case">
              {formatRelativeCs(m.createdAt)}
            </span>
          </p>
          <p className="whitespace-pre-wrap">{m.text}</p>
        </div>
      ))}
    </div>
  );
}