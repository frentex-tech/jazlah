import { Money } from '@common/money/money';
import { FixedClock } from '@common/time/fixed-clock.fake';
import { InMemoryAuditLog } from '@infra/audit/in-memory-audit-log.fake';
import type { CoverageService } from '@modules/coverage';
import type { CookingJobItem } from '../domain/cooking-job-item.type';
import { InMemoryCookingJobs } from '../domain/fakes/in-memory-cooking-jobs.fake';
import { InMemoryCookingKitchens } from '../domain/fakes/in-memory-cooking-kitchens.fake';
import { CookingJobPresenter } from './cooking-job-presenter';

/**
 * What the cooking use case specs share: the in-memory jobs and kitchens, a clock at
 * 2026-12-24 08:00 Riyadh, the audit log, the realtime messages sent, a transaction
 * runner that only runs, coverage (every point in `zone-1`), a two-hour assign lead and
 * the presenter on them. `item()` is one cooked line of `dish-1`.
 */
export function buildCookingKit() {
  const jobs = new InMemoryCookingJobs();
  const kitchens = new InMemoryCookingKitchens();
  const clock = new FixedClock(new Date('2026-12-24T05:00:00.000Z'));
  const audit = new InMemoryAuditLog();
  const emitted: { room: string; event: string; payload: unknown }[] = [];
  const realtime = {
    emitTo: (room: string, event: string, payload: unknown) => {
      emitted.push({ room, event, payload });
    },
  };
  const transactions = { run: <T>(work: () => Promise<T>) => work() };
  const coverage = {
    findZone: (point: unknown) =>
      Promise.resolve(
        point === null
          ? null
          : {
              id: 'zone-1',
              name: { ar: 'الملقا', en: 'Al Malqa' },
              city: 'الرياض',
            },
      ),
  } as Pick<CoverageService, 'findZone'>;
  const settings = {
    current: () => Promise.resolve({ cookingAssignLeadMinutes: 120 }),
  };
  /** The occasion type name of an order placed from an occasion request, by order id. */
  const occasionTypes = new Map<string, { ar: string; en: string }>();
  const present = new CookingJobPresenter(settings, coverage, {
    execute: (orderIds: readonly string[]) =>
      Promise.resolve(
        new Map(
          orderIds.flatMap((id) => {
            const name = occasionTypes.get(id);
            return name === undefined ? [] : [[id, name] as const];
          }),
        ),
      ),
  });
  const item = (overrides: Partial<CookingJobItem> = {}): CookingJobItem => ({
    orderItemId: 'item-1',
    dishId: 'dish-1',
    dishName: { ar: 'مندي', en: 'Mandi' },
    quantity: 2,
    servings: 8,
    dishCost: Money.of(18_000),
    notes: null,
    ...overrides,
  });
  return {
    jobs,
    kitchens,
    clock,
    audit,
    emitted,
    realtime,
    transactions,
    coverage,
    present,
    occasionTypes,
    item,
  };
}
