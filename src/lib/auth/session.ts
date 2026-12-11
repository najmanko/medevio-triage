import { cookies } from "next/headers";
import { verifyEdgeSessionToken } from "@/lib/auth/edge-session";
import { getAppPassword } from "@/lib/config";

export const SESSION_COOKIE = "triage_session";

export async function isAuthenticated(): Promise<boolean> {
  const password = getAppPassword();
  if (!password) return true;
  const store = await cookies();
  const token = store.get(SESSION_COOKIE)?.value;
  if (!token) return false;
  return verifyEdgeSessionToken(token, password);
}

export function passwordProtectionEnabled() {
  return Boolean(getAppPassword());
}