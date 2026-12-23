import { Module } from '@nestjs/common';
import { CLOCK } from '@common/time/clock.port';
import { SystemClock } from '@common/time/system-clock';
import { OCCASION_DAY_BOOKINGS } from './domain/ports/occasion-day-bookings.port';
import { OCCASION_REQUESTS } from './domain/ports/occasion-request.repository.port';
import { OCCASION_SETTINGS } from './domain/ports/occasion-settings.repository.port';
import { OCCASION_TYPES } from './domain/ports/occasion-type.repository.port';
import { PrismaOccasionDayBookings } from './infrastructure/prisma-occasion-day-bookings';
import { PrismaOccasionRequestRepository } from './infrastructure/prisma-occasion-request.repository';
import { PrismaOccasionSettingsRepository } from './infrastructure/prisma-occasion-settings.repository';
import { PrismaOccasionTypeRepository } from './infrastructure/prisma-occasion-type.repository';

/**
 * Occasion requests (OCC-API-1, contract `docs/contracts/v11-part3/occasions.md`): a
 * customer asks for carcasses on one event day, quoted automatically under the review
 * thresholds or by an admin, then accepted and paid (#122). Behind the `occasions` flag
 * (the admin settings are not). Four layers. The use cases, controllers and the
 * quote-expiry job are added on top of these repositories.
 */
@Module({
  providers: [
    { provide: OCCASION_REQUESTS, useClass: PrismaOccasionRequestRepository },
    { provide: OCCASION_SETTINGS, useClass: PrismaOccasionSettingsRepository },
    { provide: OCCASION_DAY_BOOKINGS, useClass: PrismaOccasionDayBookings },
    { provide: OCCASION_TYPES, useClass: PrismaOccasionTypeRepository },
    { provide: CLOCK, useClass: SystemClock },
  ],
})
export class OccasionsModule {}
