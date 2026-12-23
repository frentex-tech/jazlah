import { registerDecorator, type ValidationOptions } from 'class-validator';

const TIME_OF_DAY = /^([01]\d|2[0-3]):[0-5]\d$/;

/**
 * A time of day written `HH:mm`, 24 hours (`00:00` to `23:59`); anything else, a
 * non-string too, fails with the constraint `isTimeOfDay`.
 */
export function IsTimeOfDay(options?: ValidationOptions): PropertyDecorator {
  return (target: object, propertyName: string | symbol) => {
    registerDecorator({
      name: 'isTimeOfDay',
      target: target.constructor,
      propertyName: String(propertyName),
      options,
      validator: {
        validate: (value: unknown) =>
          typeof value === 'string' && TIME_OF_DAY.test(value),
        defaultMessage: () => 'must be a time of day, HH:mm',
      },
    });
  };
}
