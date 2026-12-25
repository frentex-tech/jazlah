import { AppError } from '@common/errors/app-error';
import { ErrorCode } from '@common/errors/error-code.enum';
import { mapPrismaError } from '@infra/database/map-prisma-error';

/**
 * The database error as an AppError (mapPrismaError), with the name of the unique
 * constraint it violated, if any: for a repository that answers a known key in its own way.
 */
export function violatedConstraint(error: unknown): {
  mapped: unknown;
  constraint: string | undefined;
} {
  try {
    mapPrismaError(error);
  } catch (mapped) {
    const details: unknown =
      mapped instanceof AppError && mapped.code === ErrorCode.CONFLICT
        ? mapped.details
        : undefined;
    return {
      mapped,
      constraint:
        typeof details === 'object' &&
        details !== null &&
        'constraint' in details &&
        typeof details.constraint === 'string'
          ? details.constraint
          : undefined,
    };
  }
}
