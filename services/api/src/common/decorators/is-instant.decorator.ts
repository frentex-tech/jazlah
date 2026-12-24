import {
  isISO8601,
  registerDecorator,
  type ValidationOptions,
} from 'class-validator';

/** A time of day and a zone after the date: what makes an ISO 8601 string one instant. */
const TIME_AND_ZONE = /T\d{2}:\d{2}(:\d{2}(\.\d{1,9})?)?(Z|[+-]\d{2}:?\d{2})$/u;

/**
 * One instant in ISO 8601 with its time and zone (`2027-04-25T21:00:00.000Z`,
 * `2027-04-26T00:00:00+03:00`). A date alone (`2027-04-26`) or a time without a zone
 * fails, since either would be read in the server's zone (QA ADH-F1); the constraint is
 * `isISO8601`, the name the frontend guides use.
 */
export function IsInstant(options?: ValidationOptions): PropertyDecorator {
  return (target: object, propertyName: string | symbol) => {
    registerDecorator({
      name: 'isISO8601',
      target: target.constructor,
      propertyName: String(propertyName),
      options,
      validator: {
        validate: (value: unknown) =>
          typeof value === 'string' &&
          isISO8601(value, { strict: true }) &&
          TIME_AND_ZONE.test(value),
        defaultMessage: () =>
          'must be an ISO 8601 instant with a time and a zone',
      },
    });
  };
}
