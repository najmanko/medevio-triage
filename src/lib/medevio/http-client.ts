import { getMedevioConfig } from "@/lib/config";
import { MedevioClientError } from "@/lib/medevio/errors";
import type { MedevioApiError } from "@/lib/medevio/types";

type HttpMethod = "GET" | "POST" | "PATCH" | "PUT";

export class MedevioHttpClient {
  private readonly apiKey: string;
  private readonly apiRoot: string;
  private readonly clinicSlug: string;

  constructor() {
    const cfg = getMedevioConfig();
    if (!cfg.apiKey) {
      throw new Error("MedevioHttpClient requires MEDEVIO_API_KEY");
    }
    this.apiKey = cfg.apiKey;
    this.apiRoot = cfg.apiRoot;
    this.clinicSlug = cfg.clinicSlug;
  }

  get clinicPath() {
    return `${this.apiRoot}/clinics/${this.clinicSlug}`;
  }

  async request<T>(
    method: HttpMethod,
    path: string,
    body?: unknown,
    query?: Record<string, string | undefined>,
  ): Promise<T> {
    const url = new URL(`${this.apiRoot}${path}`);
    if (query) {
      for (const [key, value] of Object.entries(query)) {
        if (value !== undefined) url.searchParams.set(key, value);
      }
    }

    const res = await fetch(url, {
      method,
      headers: {
        Authorization: `Bearer ${this.apiKey}`,
        "Content-Type": "application/json",
        Accept: "application/json",
      },
      body: body !== undefined ? JSON.stringify(body) : undefined,
      cache: "no-store",
    });

    const text = await res.text();
    let json: unknown = null;
    if (text) {
      try {
        json = JSON.parse(text);
      } catch {
        json = text;
      }
    }

    if (!res.ok) {
      const err = json as MedevioApiError | null;
      throw new MedevioClientError(
        err?.error ?? `Medevio API error (${res.status})`,
        res.status,
        err?.code,
      );
    }

    if (
      json &&
      typeof json === "object" &&
      "data" in (json as Record<string, unknown>)
    ) {
      return (json as { data: T }).data;
    }

    return json as T;
  }

  clinicRequest<T>(
    method: HttpMethod,
    suffix: string,
    body?: unknown,
    query?: Record<string, string | undefined>,
  ) {
    return this.request<T>(method, `/clinics/${this.clinicSlug}${suffix}`, body, query);
  }
}