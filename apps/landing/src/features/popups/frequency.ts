import type { components } from "@jazlah/api-client";

export type PublicPopup = components["schemas"]["PublicPopupResponseDto"];
export type PopupFrequency = PublicPopup["frequency"];

export const POPUPS_STORAGE_KEY = "jazla:web:popups:seen:v1";

/**
 * Returns the current calendar day in Asia/Riyadh as YYYY-MM-DD (Latin digits).
 */
export function riyadhDayKey(now: Date = new Date()): string {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Riyadh",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(now);
  const year = parts.find((p) => p.type === "year")?.value ?? "0000";
  const month = parts.find((p) => p.type === "month")?.value ?? "01";
  const day = parts.find((p) => p.type === "day")?.value ?? "01";
  return `${year}-${month}-${day}`;
}

export type SeenPopupMap = Record<string, string>;

export function readSeenMap(
  storage?: Pick<Storage, "getItem"> | null,
): SeenPopupMap {
  try {
    const store =
      storage !== undefined
        ? storage
        : typeof window !== "undefined"
          ? window.localStorage
          : null;
    if (!store) return {};
    const raw = store.getItem(POPUPS_STORAGE_KEY);
    if (!raw) return {};
    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
      return {};
    }
    const out: SeenPopupMap = {};
    for (const [k, v] of Object.entries(parsed)) {
      if (typeof v === "string") out[k] = v;
    }
    return out;
  } catch {
    // Blocked or corrupted browser storage must never break the home page.
    return {};
  }
}

export function writeSeenMap(
  map: SeenPopupMap,
  storage?: Pick<Storage, "setItem"> | null,
): void {
  try {
    const store =
      storage !== undefined
        ? storage
        : typeof window !== "undefined"
          ? window.localStorage
          : null;
    if (!store) return;
    store.setItem(POPUPS_STORAGE_KEY, JSON.stringify(map));
  } catch {
    // Blocked or full browser storage must never break the home page.
  }
}

export function shouldShowGuestPopup(
  popup: Pick<PublicPopup, "id" | "frequency">,
  seen: SeenPopupMap,
  now: Date = new Date(),
): boolean {
  const lastSeen = seen[popup.id];
  if (popup.frequency === "every_open") return true;
  if (popup.frequency === "once") return !lastSeen;
  if (popup.frequency === "daily") return lastSeen !== riyadhDayKey(now);
  return false;
}

export function pickGuestPopup<
  T extends Pick<PublicPopup, "id" | "frequency">,
>(items: readonly T[], seen: SeenPopupMap, now: Date = new Date()): T | null {
  for (const item of items) {
    if (shouldShowGuestPopup(item, seen, now)) return item;
  }
  return null;
}

export function recordGuestPopupSeen(
  popup: Pick<PublicPopup, "id" | "frequency">,
  seen: SeenPopupMap,
  now: Date = new Date(),
): SeenPopupMap {
  if (popup.frequency === "every_open") return seen;
  const value = popup.frequency === "once" ? "once" : riyadhDayKey(now);
  return { ...seen, [popup.id]: value };
}

/**
 * Pop-ups are allowed on the home page only (/{lang} or /{lang}/),
 * never over checkout, login, stories, or any other route.
 */
export function isHomePagePath(pathname: string | null | undefined): boolean {
  if (!pathname) return false;
  return /^\/(ar|en)\/?$/.test(pathname);
}
