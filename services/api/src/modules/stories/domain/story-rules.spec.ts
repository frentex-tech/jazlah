import { firstNameOf } from './first-name-of';
import { mediaKindOf } from './media-kind-of';

describe('story rules', () => {
  it('shows only the first word of the name', () => {
    expect(firstNameOf('  خالد  العتيبي ')).toBe('خالد');
    expect(firstNameOf('نورة')).toBe('نورة');
  });

  it('marks a video type as a video, anything else as a photo', () => {
    expect(mediaKindOf('video/mp4')).toBe('video');
    expect(mediaKindOf('image/webp')).toBe('photo');
    expect(mediaKindOf(null)).toBe('photo');
  });
});
