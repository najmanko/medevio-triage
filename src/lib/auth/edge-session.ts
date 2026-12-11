const SESSION_MARKER = "triage-v1";

async function sessionDigest(secret: string) {
  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const sig = await crypto.subtle.sign(
    "HMAC",
    key,
    new TextEncoder().encode(SESSION_MARKER),
  );
  return Array.from(new Uint8Array(sig))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

export async function createEdgeSessionToken(secret: string) {
  return sessionDigest(secret);
}

export async function verifyEdgeSessionToken(token: string, secret: string) {
  const expected = await sessionDigest(secret);
  return token === expected;
}