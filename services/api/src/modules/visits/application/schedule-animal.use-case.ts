import { Injectable } from '@nestjs/common';
import { notImplemented } from '@common/errors/not-implemented';
import type { ScheduleAnimalCommand } from './schedule-animal-command.type';

/**
 * Schedules the slaughter as a carcass order (animals.md §4.3).
 * Stub: answers NOT_IMPLEMENTED until #167's logic lands.
 */
@Injectable()
export class ScheduleAnimalUseCase {
  execute(input: ScheduleAnimalCommand): Promise<never> {
    return notImplemented('#167', input);
  }
}
