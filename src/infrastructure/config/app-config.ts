const DEFAULT_API_BASE =
  "https://api.medevio.dev/external/v1/clinics/connect-test-jozef-najman";
const DEFAULT_CLINIC_SLUG = "connect-test-jozef-najman";
const DEFAULT_GATEWAY_MODEL = "google/gemini-2.5-flash";

function stripTrailingSlash(url: string) {
  return url.replace(/\/$/, "");
}

function readEnv(key: string): string | undefined {
  const value = process.env[key]?.trim();
  return value || undefined;
}

export interface MedevioConnectionConfig {
  apiKey?: string;
  apiRoot: string;
  clinicSlug: string;
  isDemo: boolean;
}

export interface AppConfig {
  medevio: MedevioConnectionConfig;
  appPassword?: string;
  aiModel: string;
  openaiApiKey?: string;
  anthropicApiKey?: string;
  aiGatewayApiKey?: string;
  /** True on Vercel — AI Gateway OIDC is resolved by createGateway() at request time. */
  isVercel: boolean;
}

export function resolveMedevioConnection(
  rawBase = DEFAULT_API_BASE,
  apiKey?: string,
  clinicSlugOverride?: string,
): MedevioConnectionConfig {
  let clinicSlug = clinicSlugOverride || DEFAULT_CLINIC_SLUG;
  let clinicBaseUrl = stripTrailingSlash(rawBase);

  const clinicPathMatch = clinicBaseUrl.match(
    /\/external\/v1\/clinics\/([^/]+)\/?$/,
  );
  if (clinicPathMatch) {
    clinicSlug = clinicPathMatch[1];
    clinicBaseUrl = clinicBaseUrl.replace(/\/[^/]+\/?$/, "");
  }

  const apiRoot = stripTrailingSlash(
    clinicBaseUrl.replace(/\/clinics\/[^/]+\/?$/, ""),
  );

  return {
    apiKey,
    apiRoot,
    clinicSlug,
    isDemo: !apiKey,
  };
}

export function loadAppConfig(): AppConfig {
  const apiKey = readEnv("MEDEVIO_API_KEY");
  return {
    medevio: resolveMedevioConnection(
      readEnv("MEDEVIO_API_BASE"),
      apiKey,
      readEnv("MEDEVIO_CLINIC_SLUG"),
    ),
    appPassword: readEnv("APP_PASSWORD"),
    aiModel: readEnv("AI_MODEL") ?? DEFAULT_GATEWAY_MODEL,
    openaiApiKey: readEnv("OPENAI_API_KEY"),
    anthropicApiKey: readEnv("ANTHROPIC_API_KEY"),
    aiGatewayApiKey: readEnv("AI_GATEWAY_API_KEY"),
    isVercel: readEnv("VERCEL") === "1" || Boolean(readEnv("VERCEL")),
  };
}

export function hasLlmBackend(config: AppConfig): boolean {
  return Boolean(
    config.openaiApiKey ||
      config.anthropicApiKey ||
      config.aiGatewayApiKey ||
      config.isVercel,
  );
}