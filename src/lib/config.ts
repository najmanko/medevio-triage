const DEFAULT_API_BASE =
  "https://api.medevio.dev/external/v1/clinics/connect-test-jozef-najman";
const DEFAULT_CLINIC_SLUG = "connect-test-jozef-najman";

function stripTrailingSlash(url: string) {
  return url.replace(/\/$/, "");
}

/** Medevio external API base including clinic path segment when using env override. */
export function getMedevioConfig() {
  const rawBase = process.env.MEDEVIO_API_BASE?.trim() || DEFAULT_API_BASE;
  const apiKey = process.env.MEDEVIO_API_KEY?.trim();
  const isDemo = !apiKey;

  let clinicSlug =
    process.env.MEDEVIO_CLINIC_SLUG?.trim() || DEFAULT_CLINIC_SLUG;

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
  return process.env.APP_PASSWORD?.trim() || null;
}

export function getAiModel() {
  return process.env.AI_MODEL?.trim() || "google/gemini-2.5-flash";
}

export function hasAiGateway() {
  return Boolean(
    process.env.AI_GATEWAY_API_KEY?.trim() || process.env.VERCEL_OIDC_TOKEN,
  );
}