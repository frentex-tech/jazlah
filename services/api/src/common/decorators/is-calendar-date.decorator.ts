import { registerDecorator, type ValidationOptions } from 'class-validator';
import { RiyadhCalendar } from '../time/riyadh-calendar';

/**
 * A real calendar day written `yyyy-MM-dd` (not `2027-02-30`); anything else, a non-string
 * too, fails with the constraint `isCalendarDate`, the name the frontend guides use.
 */
export function IsCalendarDate(options?: ValidationOptions): PropertyDecorator {
  return (target: object, propertyName: string | symbol) => {
    registerDecorator({
      name: 'isCalendarDate',
      target: target.constructor,
      propertyName: String(propertyName),
      options,
      validator: {
        validate: (value: unknown) =>
          typeof value === 'string' && RiyadhCalendar.isCalendarDate(value),
        defaultMessage: () => 'must be a calendar day, yyyy-MM-dd',
      },
    });
  };
}
