import { Inject, Injectable } from '@nestjs/common';
import { OutboxWriter } from '@infra/database/outbox-writer';
import { FeatureFlagsService } from '@modules/settings';
import type { AnimalNotices } from '../domain/ports/animal-notices.port';
import {
  RESERVED_ANIMAL_VENDORS,
  type ReservedAnimalVendors,
} from '../domain/ports/reserved-animal-vendors.port';
import type { ReservedAnimal } from '../domain/reserved-animal.type';

const TOPIC = 'notifications.transactional';
const HOUR_MS = 3_600_000;

/**
 * `AnimalNotices` on the notifications outbox (`notifications.transactional`, animals.md
 * §7), route `animal` with the animal id, keyed by kind and animal so a repeat sends
 * nothing twice. Writes nothing while `visits` is off (§1). Only customers have an inbox
 * and devices today, so the vendor notices (`depositPaid`'s and `depositExpired`'s vendor
 * copy, `cancelledByCustomer`) write nothing: shortcut: send them once vendor staff
 * notifications exist.
 */
@Injectable()
export class OutboxAnimalNotices implements AnimalNotices {
  constructor(
    @Inject(OutboxWriter)
    private readonly outbox: Pick<OutboxWriter, 'write'>,
    @Inject(FeatureFlagsService)
    private readonly flags: Pick<FeatureFlagsService, 'isEnabled'>,
    @Inject(RESERVED_ANIMAL_VENDORS)
    private readonly vendors: ReservedAnimalVendors,
  ) {}

  async registered(animal: ReservedAnimal): Promise<void> {
    const due = animal.depositDueAt;
    await this.write('animal_registered', animal, {
      ...(await this.vendorOf(animal)),
      ...(due === null
        ? { variant: 'no_deposit' }
        : { hours: hoursUntil(animal.registeredAt, due) }),
    });
  }

  async depositDueSoon(animal: ReservedAnimal, now: Date): Promise<void> {
    if (animal.depositDueAt === null) return;
    await this.write('animal_deposit_due_soon', animal, {
      hours: hoursUntil(now, animal.depositDueAt),
    });
  }

  depositPaid(animal: ReservedAnimal): Promise<void> {
    return this.write('animal_deposit_paid', animal, {});
  }

  depositExpired(animal: ReservedAnimal): Promise<void> {
    return this.write('animal_deposit_expired', animal, {});
  }

  async cancelledByVendor(animal: ReservedAnimal): Promise<void> {
    await this.write('animal_cancelled_by_vendor', animal, {
      ...(await this.vendorOf(animal)),
      ...(animal.refundStatus === null ? {} : { variant: 'refund' }),
    });
  }

  /** The vendor has no inbox yet (see the class comment). */
  cancelledByCustomer(): Promise<void> {
    return Promise.resolve();
  }

  private async vendorOf(
    animal: ReservedAnimal,
  ): Promise<Readonly<Record<string, string>>> {
    const vendor = (await this.vendors.vendorsOf([animal.vendorId])).get(
      animal.vendorId,
    );
    return vendor === undefined
      ? {}
      : { vendorAr: vendor.name.ar, vendorEn: vendor.name.en };
  }

  private async write(
    kind: string,
    animal: ReservedAnimal,
    values: Readonly<Record<string, string>>,
  ): Promise<void> {
    if (!(await this.flags.isEnabled('visits'))) return;
    await this.outbox.write(`${kind}:${animal.id}`, TOPIC, {
      userId: animal.userId,
      reservedAnimalId: animal.id,
      kind,
      tag: animal.tagNumber,
      ...values,
    });
  }
}

/** Whole hours from `from` to `to`, rounded up, at least 1 (`{hours}` in the copy). */
function hoursUntil(from: Date, to: Date): string {
  return String(
    Math.max(1, Math.ceil((to.getTime() - from.getTime()) / HOUR_MS)),
  );
}
