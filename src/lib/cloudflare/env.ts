import { getCloudflareContext } from "@opennextjs/cloudflare";

export interface TriageCloudflareEnv {
  DEMO_KV?: KVNamespace;
  AI?: Ai;
  MEDEVIO_API_BASE?: string;
  MEDEVIO_CLINIC_SLUG?: string;
  MEDEVIO_API_KEY?: string;
  APP_PASSWORD?: string;
  AI_MODEL?: string;
  OPENAI_API_KEY?: string;
  ANTHROPIC_API_KEY?: string;
}

export function tryGetCloudflareEnv(): TriageCloudflareEnv | undefined {
  try {
    return getCloudflareContext().env as TriageCloudflareEnv;
  } catch {
    return undefined;
  }
}

export async function getCloudflareEnvAsync(): Promise<
  TriageCloudflareEnv | undefined
> {
  try {
    const { env } = await getCloudflareContext({ async: true });
    return env as TriageCloudflareEnv;
  } catch {
    return undefined;
  }
}

export function readEnvString(key: string): string | undefined {
  const fromCf = tryGetCloudflareEnv()?.[key as keyof TriageCloudflareEnv];
  if (typeof fromCf === "string" && fromCf.trim()) {
    return fromCf.trim();
  }
  const fromProcess = process.env[key]?.trim();
  return fromProcess || undefined;
}