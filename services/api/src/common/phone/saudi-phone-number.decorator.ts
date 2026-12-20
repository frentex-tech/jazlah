import { applyDecorators } from '@nestjs/common';
import { Transform } from 'class-transformer';
import { registerDecorator, type ValidationOptions } from 'class-validator';
import { compactPhoneInput } from './compact-phone-input';
import { normalizeSaudiPhoneNumber } from './normalize-saudi-phone-number';

const E164_SAUDI_PHONE = /^\+966(?:5\d{8}|1[1-467]\d{7})$/;
/** A Saudi unified number (`920XXXXXX`), dialled as is. */
const UNIFIED_NUMBER = /^920\d{6}$/;

function IsSaudiPhoneNumber(
  unified: boolean,
  options?: ValidationOptions,
): PropertyDecorator {
  return (target: object, propertyName: string | symbol) => {
    registerDecorator({
      name: 'isSaudiPhoneNumber',
      target: target.constructor,
      propertyName: String(propertyName),
      options,
      validator: {
        validate: (value: unknown) =>
          typeof value === 'string' &&
          (E164_SAUDI_PHONE.test(value) ||
            (unified && UNIFIED_NUMBER.test(value))),
        defaultMessage: () =>
          unified
            ? 'must be a Saudi mobile, landline or unified number'
            : 'must be a Saudi mobile or landline number',
      },
    });
  };
}

/**
 * For a DTO property holding a Saudi contact number, mobile or landline. The value is
 * accepted in every form `normalizeSaudiPhoneNumber` accepts and the property then holds
 * it in E.164 (`+9665XXXXXXXX` or `+9661XXXXXXXX`); anything else fails validation with
 * the constraint `isSaudiPhoneNumber`. With `unified`, a unified number (`920XXXXXX`,
 * separators and Arabic digits allowed) is accepted too and held as its 9 digits. Never
 * for sign-in: that is SaudiMobileNumber.
 */
export function SaudiPhoneNumber({ unified = false } = {}): PropertyDecorator {
  return applyDecorators(
    Transform(({ value }: { value: unknown }) => {
      if (typeof value !== 'string') return value;
      const compact = compactPhoneInput(value);
      if (unified && UNIFIED_NUMBER.test(compact)) return compact;
      return normalizeSaudiPhoneNumber(value) ?? value;
    }),
    IsSaudiPhoneNumber(unified),
  );
}
