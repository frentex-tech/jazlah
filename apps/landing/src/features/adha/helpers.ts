import type { components } from '@jazlah/api-client';
import { adhaCopy } from '@/content/adha';
import { formatRiyadhDate } from '@/features/shared/display';
import type { Locale } from '@/site';

export type PublicAdhaSeason = components['schemas']['PublicAdhaSeasonResponseDto'];
export type PublicAdhaVendorDays = components['schemas']['PublicAdhaVendorDaysResponseDto'];
export type AdhaSlot = PublicAdhaVendorDays['days'][number]['slots'][number];

export const ADHA_CHOICE_STORAGE_KEY = 'jazla:web:adha-choice:v1';

export type AdhaChoice = {
  vendorId: string;
  productId: string;
  date: string;
  slotId: string;
};

export function saveAdhaChoice(
  choice: AdhaChoice | null,
  storage: Pick<Storage, 'setItem' | 'removeItem'> | null = typeof window !== 'undefined' ? window.sessionStorage : null,
): void {
  if (!storage) return;
  if (!choice || !choice.date || !choice.slotId) {
    storage.removeItem(ADHA_CHOICE_STORAGE_KEY);
    return;
  }
  storage.setItem(ADHA_CHOICE_STORAGE_KEY, JSON.stringify(choice));
}

export function loadAdhaChoice(
  storage: Pick<Storage, 'getItem'> | null = typeof window !== 'undefined' ? window.sessionStorage : null,
): AdhaChoice | null {
  if (!storage) return null;
  try {
    const raw = storage.getItem(ADHA_CHOICE_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<AdhaChoice>;
    if (
      typeof parsed.vendorId === 'string' &&
      typeof parsed.productId === 'string' &&
      typeof parsed.date === 'string' &&
      typeof parsed.slotId === 'string' &&
      parsed.date.length > 0 &&
      parsed.slotId.length > 0
    ) {
      return {
        vendorId: parsed.vendorId,
        productId: parsed.productId,
        date: parsed.date,
        slotId: parsed.slotId,
      };
    }
    return null;
  } catch {
    return null;
  }
}

export function slotHasRoom(slot: Pick<AdhaSlot, 'isAvailable' | 'remaining'>, carcasses: number): boolean {
  const needed = Math.max(1, Math.trunc(carcasses));
  return slot.isAvailable && slot.remaining >= needed;
}

export function seasonPhaseLabel(
  lang: Locale,
  season: Pick<PublicAdhaSeason, 'phase' | 'bookingOpensAt'>,
  now: Date = new Date(),
): string {
  const t = adhaCopy[lang].phases;
  if (season.phase === 'early') return t.early;
  if (season.phase === 'direct') return t.direct;
  const opens = new Date(season.bookingOpensAt);
  if (!Number.isNaN(opens.getTime()) && now.getTime() < opens.getTime()) {
    return t.opensAt(formatRiyadhDate(lang, season.bookingOpensAt));
  }
  return t.ended;
}

export function adhaCartCarcasses(lines: ReadonlyArray<{ quantity: number }>): number {
  return lines.reduce((sum, line) => sum + Math.max(0, Math.trunc(line.quantity)), 0);
}
