import { Inject, Injectable } from '@nestjs/common';
import {
  VISIT_SCHEDULE,
  type VisitSchedule,
} from '../domain/ports/visit-schedule.port';
import type { VisitSettings } from '../domain/visit-settings.type';

/** The admin's visit settings (§5.4, §8). */
@Injectable()
export class GetAdminVisitSettingsUseCase {
  constructor(
    @Inject(VISIT_SCHEDULE)
    private readonly schedule: Pick<VisitSchedule, 'settings'>,
  ) {}

  execute(): Promise<VisitSettings> {
    return this.schedule.settings();
  }
}
