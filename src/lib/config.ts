import { readEnvString } from "@/lib/cloudflare/env";

const DEFAULT_API_BASE =
  "https://api.medevio.dev/external/v1/clinics/connect-test-jozef-najman";
const DEFAULT_CLINIC_SLUG = "connect-test-jozef-najman";

const DEFAULT_WORKERS_AI_MODEL = "@cf/meta/llama-3.3-70b-instruct-fp8-fast";

function stripTrailingSlash(url: string) {
  return url.replace(/\/$/, "");
}

/** Medevio external API base including clinic path segment when using env override. */
export function getMedevioConfig() {
  const rawBase = readEnvString("MEDEVIO_API_BASE") || DEFAULT_API_BASE;
  const apiKey = readEnvString("MEDEVIO_API_KEY");
  const isDemo = !apiKey;

  let clinicSlug = readEnvString("MEDEVIO_CLINIC_SLUG") || DEFAULT_CLINIC_SLUG;

  let clinicBaseUrl = stripTrailingSlash(rawBase);

  const clinicPathMatch = clinicBaseUrl.match(
    /\/external\/v1\/clinics\/([^/]+)\/?$/,
  );
  if (clinicPathMatch) {
    clinicSlug = clinicPathMatch[1];
    clinicBaseUrl = clinicBaseUrl.replace(/\/[^/]+\/?$/, "");
  }

  const apiRoot = clinicBaseUrl.replace(/\/clinics\/[^/]+\/?$/, "");

  return {
    apiKey,
    isDemo,
    clinicSlug,
    clinicBaseUrl,
    apiRoot: stripTrailingSlash(apiRoot),
  };
}

export function getAppPassword() {
  return readEnvString("APP_PASSWORD") || null;
}

/** Workers AI model id (must start with @cf/ unless external provider env is set). */
export function getAiModelId() {
  return readEnvString("AI_MODEL") || DEFAULT_WORKERS_AI_MODEL;
}