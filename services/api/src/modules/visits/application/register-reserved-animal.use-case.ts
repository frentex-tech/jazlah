import { Inject, Injectable } from '@nestjs/common';
import { AppError } from '@common/errors/app-error';
import { ErrorCode } from '@common/errors/error-code.enum';
import { Money } from '@common/money/money';
import { CLOCK, type Clock } from '@common/time/clock.port';
import { TransactionRunner } from '@infra/database/transaction-runner';
import { ANIMAL_PHOTO_PURPOSE } from '../domain/animal-photo-purpose.constants';
import { ReservedAnimalStateMachine } from '../domain/reserved-animal.state-machine';
import {
  ANIMAL_NOTICES,
  type AnimalNotices,
} from '../domain/ports/animal-notices.port';
import {
  RESERVED_ANIMAL_CATALOG,
  type ReservedAnimalCatalog,
} from '../domain/ports/reserved-animal-catalog.port';
import {
  RESERVED_ANIMAL_PHOTOS,
  type ReservedAnimalPhotos,
} from '../domain/ports/reserved-animal-photos.port';
import {
  RESERVED_ANIMALS,
  type ReservedAnimalRepository,
} from '../domain/ports/reserved-animal-repository.port';
import {
  RESERVED_ANIMAL_SETTINGS,
  type ReservedAnimalSettings,
} from '../domain/ports/reserved-animal-settings.port';
import {
  VISIT_BOOKING_READER,
  type VisitBookingReader,
} from '../domain/ports/visit-booking-reader.port';
import {
  VISIT_EARNINGS,
  type VisitEarnings,
} from '../domain/ports/visit-earnings.port';
import {
  VISIT_SCHEDULE,
  type VisitSchedule,
} from '../domain/ports/visit-schedule.port';
import { visitFeeEarning } from '../domain/visit-earnings-of';
import { assertVisitsEnabled } from './assert-visits-enabled';
import type { RegisterReservedAnimalCommand } from './register-reserved-animal-command.type';
import { loadOneAnimalView } from './load-one-animal-view';
import { ReservedAnimalViewLoader } from './reserved-animal-view-loader';
import type { ReservedAnimalView } from './reserved-animal-view.type';

/**
 * The vendor registers an animal from a `checked_in` or `completed` booking (animals.md
 * §4.1). NOT_FOUND for another vendor's booking or a product/size that isn't the vendor's
 * active carcass product; VISIT_ACTION_NOT_ALLOWED for another booking status;
 * MEDIA_NOT_FOUND for a photo that isn't the staff user's ready `visits.animal-photo`
 * upload; ANIMAL_DEPOSIT_TOO_HIGH, ANIMAL_TAG_TAKEN. The first animal of a booking
 * takes its fee credit (once, even if that animal is cancelled later); the customer's
 * notice and, when the credit is under the fee, E1 for the rest (visits.md §4.4) are
 * written in the same transaction.
 */
@Injectable()
export class RegisterReservedAnimalUseCase {
  constructor(
    @Inject(VISIT_BOOKING_READER) private readonly bookings: VisitBookingReader,
    @Inject(RESERVED_ANIMAL_CATALOG)
    private readonly catalog: Pick<ReservedAnimalCatalog, 'carcassProductsOf'>,
    @Inject(RESERVED_ANIMAL_PHOTOS)
    private readonly photos: Pick<ReservedAnimalPhotos, 'findFile'>,
    @Inject(RESERVED_ANIMAL_SETTINGS)
    private readonly settings: ReservedAnimalSettings,
    @Inject(RESERVED_ANIMALS)
    private readonly animals: Pick<
      ReservedAnimalRepository,
      'create' | 'hasTakenCredit'
    >,
    @Inject(ANIMAL_NOTICES)
    private readonly notices: Pick<AnimalNotices, 'registered'>,
    @Inject(TransactionRunner)
    private readonly transactions: Pick<TransactionRunner, 'run'>,
    @Inject(CLOCK) private readonly clock: Clock,
    @Inject(ReservedAnimalViewLoader)
    private readonly views: Pick<ReservedAnimalViewLoader, 'load'>,
    @Inject(VISIT_SCHEDULE)
    private readonly schedule: Pick<VisitSchedule, 'vendor'>,
    @Inject(VISIT_EARNINGS)
    private readonly earnings: VisitEarnings,
  ) {}

  async execute(
    input: RegisterReservedAnimalCommand,
  ): Promise<ReservedAnimalView> {
    await assertVisitsEnabled(this.schedule, input.vendorId);
    const booking = await this.bookings.findForVendor(
      input.bookingId,
      input.vendorId,
    );
    if (booking === null) throw new AppError(ErrorCode.NOT_FOUND);
    if (booking.status !== 'checked_in' && booking.status !== 'completed') {
      throw new AppError(ErrorCode.VISIT_ACTION_NOT_ALLOWED, {
        details: { status: booking.status, action: 'register_animal' },
      });
    }
    const products = await this.catalog.carcassProductsOf(input.vendorId);
    const offered = products.some(
      (p) =>
        p.id === input.productId && p.sizes.some((s) => s.id === input.sizeId),
    );
    if (!offered) throw new AppError(ErrorCode.NOT_FOUND);
    if (input.photoMediaId !== null) await this.assertOwnPhoto(input);
    const depositPayHours = await this.settings.depositPayHours();
    const now = this.clock.now();

    const animal = await this.transactions.run(async () => {
      // Locked so the credit is read once against the lapse sweep (visits.md §4.4).
      const locked = await this.bookings.lockForVendor(
        booking.id,
        input.vendorId,
      );
      if (locked === null) throw new AppError(ErrorCode.NOT_FOUND);
      const creditTaken = await this.animals.hasTakenCredit(booking.id);
      const created = await this.animals.create(
        ReservedAnimalStateMachine.register(
          {
            bookingId: booking.id,
            vendorId: input.vendorId,
            userId: booking.userId,
            productId: input.productId,
            sizeId: input.sizeId,
            tagNumber: input.tagNumber,
            weightKg: input.weightKg,
            ageMonths: input.ageMonths,
            photoMediaId: input.photoMediaId,
            agreedPrice: Money.of(input.agreedPriceHalalas),
            deposit: Money.of(input.depositHalalas),
            bookingFeeCredit: creditTaken
              ? Money.zero()
              : Money.of(locked.feeCreditHalalas),
            depositPayHours,
          },
          now,
        ),
      );
      await this.notices.registered(created);
      // The credit taken stays on the animal; the rest of the paid fee is the vendor's now (E1).
      const credit = created.visitFeeCredit.halalas;
      const earned =
        credit > 0 ? visitFeeEarning(locked, locked.feeHalalas - credit) : null;
      if (earned !== null) await this.earnings.earned(earned);
      return created;
    });
    return loadOneAnimalView(this.views, animal, 'vendor');
  }

  private async assertOwnPhoto(
    input: RegisterReservedAnimalCommand,
  ): Promise<void> {
    const mediaId = input.photoMediaId;
    const file = mediaId === null ? null : await this.photos.findFile(mediaId);
    if (
      file === null ||
      file.ownerId !== input.userId ||
      file.purpose !== ANIMAL_PHOTO_PURPOSE ||
      !file.isReady
    ) {
      throw new AppError(ErrorCode.MEDIA_NOT_FOUND, { details: { mediaId } });
    }
  }
}
