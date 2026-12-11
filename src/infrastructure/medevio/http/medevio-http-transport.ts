import { MedevioClientError } from "@/domain/errors/medevio-client-error";
import type { MedevioConnectionConfig } from "@/infrastructure/config/app-config";
import {
  parseMedevioErrorPayload,
  unwrapMedevioData,
} from "@/infrastructure/medevio/http/medevio-api-response";

type HttpMethod = "GET" | "POST" | "PATCH" | "PUT";

export class MedevioHttpTransport {
  constructor(
    private readonly connection: MedevioConnectionConfig & { apiKey: string },
  ) {}

  async request<T>(
    method: HttpMethod,
    path: string,
    body?: unknown,
    query?: Record<string, string | undefined>,
  ): Promise<T> {
    const url = new URL(`${this.connection.apiRoot}${path}`);
    if (query) {
      for (const [key, value] of Object.entries(query)) {
        if (value !== undefined) url.searchParams.set(key, value);
      }
    }

    const res = await fetch(url, {
      method,
      headers: {
        Authorization: `Bearer ${this.connection.apiKey}`,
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
      parseMedevioErrorPayload(json, res.status);
    }

    try {
      return unwrapMedevioData<T>(json);
    } catch (e) {
      if (e instanceof MedevioClientError) throw e;
      throw new MedevioClientError("Invalid Medevio response", res.status);
    }
  }

  clinicRequest<T>(
    method: HttpMethod,
    suffix: string,
    body?: unknown,
    query?: Record<string, string | undefined>,
  ) {
    return this.request<T>(
      method,
      `/clinics/${this.connection.clinicSlug}${suffix}`,
      body,
      query,
    );
  }
}