import { AppError } from '@common/errors/app-error';
import { toLinkColumns } from './to-link-columns';

describe('toLinkColumns', () => {
  const id = '3f2a1b4c-0000-4000-8000-000000000001';

  it('stores nothing for no link', () => {
    expect(toLinkColumns(null)).toEqual({
      linkKind: null,
      linkId: null,
      linkUrl: null,
    });
  });

  it('stores a product id, a url, or an app screen alone', () => {
    expect(toLinkColumns({ kind: 'product', id })).toEqual({
      linkKind: 'product',
      linkId: id,
      linkUrl: null,
    });
    expect(toLinkColumns({ kind: 'url', url: 'https://a.sa' })).toEqual({
      linkKind: 'url',
      linkId: null,
      linkUrl: 'https://a.sa',
    });
    expect(toLinkColumns({ kind: 'feed' })).toEqual({
      linkKind: 'feed',
      linkId: null,
      linkUrl: null,
    });
  });

  it.each([
    [{ kind: 'store' as const }, 'link.id', 'requiredForKind'],
    [{ kind: 'url' as const }, 'link.url', 'requiredForKind'],
    [{ kind: 'feed' as const, id }, 'link.id', 'notAllowedForKind'],
    [
      { kind: 'category' as const, id, url: 'https://a.sa' },
      'link.url',
      'notAllowedForKind',
    ],
  ])('refuses %j', (link, field, constraint) => {
    let error: unknown;
    try {
      toLinkColumns(link);
    } catch (caught) {
      error = caught;
    }
    expect(error).toBeInstanceOf(AppError);
    expect((error as AppError).details).toEqual([
      { field, constraints: [constraint] },
    ]);
  });
});
