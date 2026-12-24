import {
  type ArgumentMetadata,
  Injectable,
  ValidationPipe,
} from '@nestjs/common';
import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { AppError } from '../errors/app-error';
import { ErrorCode } from '../errors/error-code.enum';
import {
  DEFERRED_FIELD_ERRORS,
  DEFERRING_DTOS,
} from './deferred-field-errors.constants';
import { findNulCharacterFields } from './find-nul-character-fields';
import { toFieldErrors } from './to-field-errors';

/** The constraint a field holding a NUL character fails. */
const NO_NUL_CONSTRAINT = 'hasNoNulCharacter';

/** Unknown properties are refused, never stripped silently. */
const VALIDATOR_OPTIONS = { whitelist: true, forbidNonWhitelisted: true };

/** The request inputs the pipe checks: what the client sends. */
const CLIENT_INPUTS: ReadonlySet<ArgumentMetadata['type']> = new Set([
  'body',
  'query',
  'param',
]);

/**
 * The global validation pipe. Strips nothing silently: an unknown property is
 * rejected (`whitelistValidation`), and every failure becomes VALIDATION_FAILED
 * with one `details` entry per invalid field.
 *
 * Before any DTO is validated, a NUL character (`\u0000`) in any string of the body,
 * the query or a path parameter, at any depth, is refused as VALIDATION_FAILED with the
 * constraint `hasNoNulCharacter` on each such field: PostgreSQL cannot store one, so it
 * would otherwise fail in a query as a 500. This holds for every endpoint, with or
 * without a DTO; values from custom decorators (the signed-in user) are not input.
 *
 * A DTO marked `DeferFieldErrors` is not refused here: its instance goes on with its field
 * errors, for the service to answer with its own rule errors in one pass.
 */
@Injectable()
export class AppValidationPipe extends ValidationPipe {
  constructor() {
    super({
      ...VALIDATOR_OPTIONS,
      transform: true,
      exceptionFactory: (errors) =>
        new AppError(ErrorCode.VALIDATION_FAILED, {
          details: toFieldErrors(errors),
        }),
    });
  }

  override async transform(
    value: unknown,
    metadata: ArgumentMetadata,
  ): Promise<unknown> {
    if (CLIENT_INPUTS.has(metadata.type)) {
      const fields = findNulCharacterFields(value, metadata.data ?? '');
      if (fields.length > 0) {
        throw new AppError(ErrorCode.VALIDATION_FAILED, {
          details: fields.map((field) => ({
            field,
            constraints: [NO_NUL_CONSTRAINT],
          })),
        });
      }
    }
    const { metatype } = metadata;
    if (
      metatype !== undefined &&
      DEFERRING_DTOS.has(metatype) &&
      typeof value === 'object' &&
      value !== null &&
      // A top-level array has no field to name: refused at once, as any DTO.
      !Array.isArray(value)
    ) {
      const instance = plainToInstance<object, object>(
        metatype as new () => object,
        value,
      );
      const errors = await validate(instance, VALIDATOR_OPTIONS);
      if (errors.length > 0) {
        DEFERRED_FIELD_ERRORS.set(instance, toFieldErrors(errors));
        return instance;
      }
    }
    return (await super.transform(value, metadata)) as unknown;
  }
}
