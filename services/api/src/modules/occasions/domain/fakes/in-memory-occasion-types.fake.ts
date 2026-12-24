import type { LocalizedText } from '@common/i18n/localized-text.type';
import type { OccasionType } from '../occasion-type.type';
import type { OccasionTypeRepository } from '../ports/occasion-type.repository.port';

/** OccasionTypeRepository in memory (unit tests only), with the aqiqah type the request fake points at. */
export class InMemoryOccasionTypes implements OccasionTypeRepository {
  /** The type id of the request each order was placed from, by order id. */
  readonly orderTypeIds = new Map<string, string>();

  constructor(
    public types: OccasionType[] = [
      {
        id: '5d0c9f2e-6a41-4c1b-9d43-0f6a2b1c8e10',
        code: 'aqiqah',
        name: { ar: 'عقيقة', en: 'Aqiqah' },
        description: { ar: 'ذبيحة المولود', en: 'For a newborn' },
        imageUrl: null,
        sortOrder: 2,
      },
    ],
  ) {}

  list(): Promise<readonly OccasionType[]> {
    return Promise.resolve(
      [...this.types].sort((a, b) => a.sortOrder - b.sortOrder),
    );
  }

  find(id: string): Promise<OccasionType | null> {
    return Promise.resolve(this.types.find((t) => t.id === id) ?? null);
  }

  namesOfOrders(
    orderIds: readonly string[],
  ): Promise<ReadonlyMap<string, LocalizedText>> {
    return Promise.resolve(
      new Map(
        orderIds.flatMap((orderId) => {
          const type = this.types.find(
            (t) => t.id === this.orderTypeIds.get(orderId),
          );
          return type === undefined ? [] : [[orderId, type.name] as const];
        }),
      ),
    );
  }
}
