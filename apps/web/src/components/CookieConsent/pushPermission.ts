import type { PushPermission } from "./consentModel";

export function pushSupported(): boolean {
  return typeof window !== "undefined" && "Notification" in window;
}

export function currentPushPermission(): PushPermission {
  if (!pushSupported()) return "unsupported";

  const permission = Notification.permission;

  return permission === "granted" || permission === "denied"
    ? permission
    : "default";
}

/**
 * Asks the browser. Call this from a click, because browsers ignore the
 * request otherwise.
 */
export async function requestPushPermission(): Promise<PushPermission> {
  if (!pushSupported()) return "unsupported";

  if (Notification.permission !== "default") return currentPushPermission();

  try {
    const result = await Notification.requestPermission();

    return result === "granted" || result === "denied" ? result : "default";
  } catch {
    return currentPushPermission();
  }
}