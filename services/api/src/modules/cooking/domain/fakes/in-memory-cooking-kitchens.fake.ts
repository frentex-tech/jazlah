import type { CookingKitchen } from '../cooking-kitchen.type';
import type { CookingKitchens } from '../ports/cooking-kitchens.port';

/** CookingKitchens in memory, for use case unit tests: `kitchens` by id, `loads` by `kitchenId|date`. */
export class InMemoryCookingKitchens implements CookingKitchens {
  readonly kitchens = new Map<string, Omit<CookingKitchen, 'booked'>>();
  readonly loads = new Map<string, number>();

  /** A kitchen in the store, active, serving `zone-1` and cooking `dish-1` by default. */
  add(
    overrides: Partial<Omit<CookingKitchen, 'booked'>> & { id: string },
  ): void {
    this.kitchens.set(overrides.id, {
      name: { ar: `مطبخ ${overrides.id}`, en: `Kitchen ${overrides.id}` },
      status: 'active',
      zoneIds: ['zone-1'],
      dishIds: ['dish-1'],
      dailyCapacity: 10,
      latitude: 24.7,
      longitude: 46.7,
      phone: '+966551234567',
      address: 'طريق الملك فهد',
      ...overrides,
    });
  }

  bookedOf(kitchenId: string, date: string): number {
    return this.loads.get(`${kitchenId}|${date}`) ?? 0;
  }

  listOn(date: string): Promise<CookingKitchen[]> {
    return Promise.resolve(
      [...this.kitchens.values()]
        .sort((a, b) => (a.id < b.id ? -1 : 1))
        .map((kitchen) => ({
          ...kitchen,
          booked: this.bookedOf(kitchen.id, date),
        })),
    );
  }

  findOn(id: string, date: string): Promise<CookingKitchen | null> {
    const kitchen = this.kitchens.get(id);
    return Promise.resolve(
      kitchen === undefined
        ? null
        : { ...kitchen, booked: this.bookedOf(id, date) },
    );
  }

  book(kitchenId: string, date: string, quantity: number): Promise<boolean> {
    const kitchen = this.kitchens.get(kitchenId);
    const booked = this.bookedOf(kitchenId, date);
    if (kitchen === undefined || booked + quantity > kitchen.dailyCapacity) {
      return Promise.resolve(false);
    }
    this.loads.set(`${kitchenId}|${date}`, booked + quantity);
    return Promise.resolve(true);
  }

  bookOverCapacity(
    kitchenId: string,
    date: string,
    quantity: number,
  ): Promise<void> {
    this.loads.set(
      `${kitchenId}|${date}`,
      this.bookedOf(kitchenId, date) + quantity,
    );
    return Promise.resolve();
  }

  free(kitchenId: string, date: string, quantity: number): Promise<void> {
    const booked = this.bookedOf(kitchenId, date) - quantity;
    if (booked < 0) throw new Error(`load of ${kitchenId} on ${date} below 0`);
    this.loads.set(`${kitchenId}|${date}`, booked);
    return Promise.resolve();
  }
}
