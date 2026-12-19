import { Money } from '@common/money/money';
import type { CharitySacrifice } from '../domain/charity-sacrifice.type';
import type { CharitySacrificeRepository } from '../domain/ports/charity-sacrifice.repository.port';
import type { CharitySettingsRepository } from '../domain/ports/charity-settings.repository.port';

/**
 * Marks the locked sacrifice full once `paid` more shares complete it, and, with
 * `autoOpenNext` and nothing else open, opens the next one from the settings. Called in
 * the transaction that pays the shares.
 */
export async function closeSacrificeIfFull(
  sacrifices: Pick<
    CharitySacrificeRepository,
    'markFull' | 'anyOpen' | 'createSacrifice'
  >,
  settings: Pick<CharitySettingsRepository, 'get'>,
  sacrifice: CharitySacrifice,
  paid: number,
): Promise<void> {
  if (
    sacrifice.status !== 'open' ||
    sacrifice.paidShares + paid < sacrifice.totalShares
  )
    return;
  await sacrifices.markFull(sacrifice.id);
  const rules = await settings.get();
  if (!rules.autoOpenNext || (await sacrifices.anyOpen())) return;
  await sacrifices.createSacrifice({
    animal: rules.nextAnimal,
    totalShares: rules.nextTotalShares,
    pricePerShare: Money.of(rules.nextPriceHalalasPerShare),
  });
}
