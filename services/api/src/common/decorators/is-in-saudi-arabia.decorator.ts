import { registerDecorator, type ValidationOptions } from 'class-validator';
import { SAUDI_ARABIA_BOUNDS } from './saudi-arabia-bounds.constants';

/**
 * For a DTO property holding a `{ lat, lng }` object: the point lies inside Saudi
 * Arabia's bounding box (SAUDI_ARABIA_BOUNDS, ends included), or validation fails on the
 * property itself with the constraint `isInSaudiArabia`. A value whose `lat` or `lng`
 * is not a finite number is left to the object's own checks (this one passes).
 */
export function IsInSaudiArabia(
  options?: ValidationOptions,
): PropertyDecorator {
  return (target: object, propertyName: string | symbol) => {
    registerDecorator({
      name: 'isInSaudiArabia',
      target: target.constructor,
      propertyName: String(propertyName),
      options,
      validator: {
        validate: (value: unknown) => {
          if (typeof value !== 'object' || value === null) return true;
          const lat = 'lat' in value ? value.lat : undefined;
          const lng = 'lng' in value ? value.lng : undefined;
          if (
            typeof lat !== 'number' ||
            typeof lng !== 'number' ||
            !Number.isFinite(lat) ||
            !Number.isFinite(lng)
          ) {
            return true;
          }
          const bounds = SAUDI_ARABIA_BOUNDS;
          return (
            lat >= bounds.lat.min &&
            lat <= bounds.lat.max &&
            lng >= bounds.lng.min &&
            lng <= bounds.lng.max
          );
        },
        defaultMessage: () => 'must be a point inside Saudi Arabia',
      },
    });
  };
}
