import { runAfterCommit } from '@infra/database/run-after-commit';
import type { PublicCatalogCache } from '../domain/ports/public-catalog-cache.port';

/**
 * `repository`, with each method named in `writes` followed by an invalidation of the
 * public catalog cache: once the write has succeeded, and after the commit when it ran
 * in a transaction (dropped on rollback). In one place, so every caller of a write is
 * covered: the use cases, a change request's approval, a later one.
 */
export function invalidateAfterWrites<T extends object>(
  repository: T,
  writes: readonly (keyof T)[],
  cache: Pick<PublicCatalogCache, 'invalidate'>,
): T {
  const names = new Set<PropertyKey>(writes);
  return new Proxy(repository, {
    get(target, property): unknown {
      const member: unknown = Reflect.get(target, property, target);
      if (typeof member !== 'function' || !names.has(property)) {
        return member;
      }
      return async (...args: unknown[]): Promise<unknown> => {
        const result: unknown = await Reflect.apply(member, target, args);
        runAfterCommit(() => cache.invalidate());
        return result;
      };
    },
  });
}
