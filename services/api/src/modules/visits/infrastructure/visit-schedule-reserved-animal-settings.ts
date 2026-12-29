import { Inject, Injectable } from '@nestjs/common';
import type { ReservedAnimalSettings } from '../domain/ports/reserved-animal-settings.port';
import {
  VISIT_SCHEDULE,
  type VisitSchedule,
} from '../domain/ports/visit-schedule.port';

/** `ReservedAnimalSettings` on the visit settings (`visit_settings`, visits.md §8). */
@Injectable()
export class VisitScheduleReservedAnimalSettings implements ReservedAnimalSettings {
  constructor(
    @Inject(VISIT_SCHEDULE)
    private readonly schedule: Pick<VisitSchedule, 'settings'>,
  ) {}

  async depositPayHours(): Promise<number> {
    return (await this.schedule.settings()).depositPayHours;
  }
}
