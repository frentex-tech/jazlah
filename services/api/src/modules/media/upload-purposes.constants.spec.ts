import { UPLOAD_PURPOSES } from './upload-purposes.constants';

describe('UPLOAD_PURPOSES', () => {
  it('accepts a QuickTime movie for stories.media only', () => {
    const accepting = Object.entries(UPLOAD_PURPOSES)
      .filter(([, policy]) =>
        (policy.contentTypes as readonly string[]).includes('video/quicktime'),
      )
      .map(([purpose]) => purpose);
    expect(accepting).toEqual(['stories.media']);
  });

  it('accepts no 3GP type anywhere', () => {
    const types = Object.values(UPLOAD_PURPOSES).flatMap(
      (policy) => policy.contentTypes as readonly string[],
    );
    expect(types.filter((type) => type.includes('3gpp'))).toEqual([]);
  });
});
