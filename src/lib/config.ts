import { loadAppConfig } from "@/infrastructure/config/app-config";

export { loadAppConfig, resolveMedevioConnection } from "@/infrastructure/config/app-config";

export function getAppPassword() {
  return loadAppConfig().appPassword ?? null;
}