import {
  registerDecorator,
  type ValidationArguments,
  type ValidationOptions,
} from 'class-validator';
import { RiyadhCalendar } from '../time/riyadh-calendar';

/**
 * For the last day `to` of a range of calendar days (`yyyy-MM-dd`) whose first day is
 * the property `fromProperty`: `to` must not be before it (constraint `minRange`) and the
 * range, both days included, spans at most `maxDays` days (constraint `maxRange`: with 31,
 * the 1st to the 31st of a month passes and the 1st to the 1st of the next fails; left
 * out, any span passes and only `minRange` applies). Either
 * value not being a calendar date is left to the property's own checks (this one passes).
 */
export function MaxDayRange(
  fromProperty: string,
  maxDays?: number,
  options?: ValidationOptions,
): PropertyDecorator {
  return (target: object, propertyName: string | symbol) => {
    const register = (name: string, accepts: (days: number) => boolean) =>
      registerDecorator({
        name,
        target: target.constructor,
        propertyName: String(propertyName),
        constraints: [fromProperty, maxDays],
        options,
        validator: {
          validate: (value: unknown, args: ValidationArguments) => {
            const from: unknown = (args.object as Record<string, unknown>)[
              fromProperty
            ];
            if (
              typeof value !== 'string' ||
              typeof from !== 'string' ||
              !RiyadhCalendar.isCalendarDate(value) ||
              !RiyadhCalendar.isCalendarDate(from)
            ) {
              return true;
            }
            return accepts(RiyadhCalendar.daysBetween(from, value));
          },
          defaultMessage: () =>
            maxDays === undefined
              ? `must be ${fromProperty} or later`
              : `must be ${fromProperty} or later, at most ${maxDays} days with both included`,
        },
      });
    register('minRange', (days) => days >= 0);
    if (maxDays !== undefined) {
      register('maxRange', (days) => days + 1 <= maxDays);
    }
  };
}
