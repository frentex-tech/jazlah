import { UPLOAD_PURPOSES } from './upload-purposes.constants';

describe('UPLOAD_PURPOSES', () => {
  it('accepts a QuickTime movie only for stories, freshness and charity proof', () => {
    const accepting = Object.entries(UPLOAD_PURPOSES)
      .filter(([, policy]) =>
        (policy.contentTypes as readonly string[]).includes('video/quicktime'),
      )
      .map(([purpose]) => purpose);
    expect(accepting).toEqual([
      'stories.media',
      'freshness.media',
      'charity.proof',
    ]);
  });

  it('keeps freshness private, bounds proof at 30MiB/30s, and restricts stamps to images', () => {
    expect(UPLOAD_PURPOSES['freshness.media']).toMatchObject({
      visibility: 'private',
      maxSizeBytes: 30 * 1024 * 1024,
      maxVideoDurationMs: 30_000,
    });
    expect(UPLOAD_PURPOSES['freshness.vet-stamp']).toEqual({
      visibility: 'private',
      contentTypes: ['image/jpeg', 'image/png', 'image/webp'],
      maxSizeBytes: 5 * 1024 * 1024,
    });
    expect(UPLOAD_PURPOSES['stories.media'].maxVideoDurationMs).toBe(30_000);
  });

  it('keeps a chat image private, images only, at most 10 MiB, behind the chat flag', () => {
    expect(UPLOAD_PURPOSES['chat.image']).toEqual({
      visibility: 'private',
      contentTypes: ['image/jpeg', 'image/png', 'image/webp'],
      maxSizeBytes: 10 * 1024 * 1024,
      feature: 'chat',
    });
  });

  it('puts both feed purposes behind the feed flag', () => {
    expect(UPLOAD_PURPOSES['feed.listing-image'].feature).toBe('feed');
    expect(UPLOAD_PURPOSES['feed.seller-document'].feature).toBe('feed');
  });

  it('accepts no 3GP type anywhere', () => {
    const types = Object.values(UPLOAD_PURPOSES).flatMap(
      (policy) => policy.contentTypes as readonly string[],
    );
    expect(types.filter((type) => type.includes('3gpp'))).toEqual([]);
  });
});
