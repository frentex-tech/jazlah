import { IsoBmffDurationReader } from './iso-bmff-duration.reader';
import { isoBmffVideo } from './iso-bmff-video.fake';
import { VIDEO_INSPECTION } from './video-inspection.constants';

describe('IsoBmffDurationReader', () => {
  it.each([0, 1] as const)(
    'reads MP4 and QuickTime version %i durations, including the 30s boundary',
    (version) => {
      for (const brand of ['isom', 'qt  ']) {
        const bytes = isoBmffVideo(30_000, { version, brand });
        expect(
          new IsoBmffDurationReader(bytes, bytes.length).durationMs(),
        ).toBe(30_000);
      }
    },
  );
  it('uses the longest movie, track or media duration instead of trusting a short movie header', () => {
    for (const options of [
      { movieMs: 31_000 },
      { trackMs: 31_000 },
      { mediaMs: 31_000 },
    ]) {
      const bytes = isoBmffVideo(10_000, options);
      expect(new IsoBmffDurationReader(bytes, bytes.length).durationMs()).toBe(
        31_000,
      );
    }
  });
  it('rounds a fractional millisecond up, preventing a just-over-30s bypass', () => {
    const bytes = isoBmffVideo(30_000.1, { timescale: 10_000 });
    expect(new IsoBmffDurationReader(bytes, bytes.length).durationMs()).toBe(
      30_001,
    );
  });
  it('refuses missing/truncated metadata and metadata beyond the bounded prefix', () => {
    const bytes = isoBmffVideo(1000);
    expect(
      new IsoBmffDurationReader(bytes.slice(0, 50), bytes.length).durationMs(),
    ).toBeNull();
    const prefix = new Uint8Array(VIDEO_INSPECTION.maxPrefixBytes);
    prefix.set(bytes.slice(0, 20));
    new DataView(prefix.buffer).setUint32(20, VIDEO_INSPECTION.maxPrefixBytes);
    prefix.set([109, 100, 97, 116], 24);
    expect(
      new IsoBmffDurationReader(prefix, prefix.length + 100).durationMs(),
    ).toBeNull();
  });
  it('refuses unsupported versions, zero timescale and unknown duration', () => {
    const version = isoBmffVideo(1000);
    version[36] = 2;
    expect(
      new IsoBmffDurationReader(version, version.length).durationMs(),
    ).toBeNull();
    const scale = isoBmffVideo(1000);
    new DataView(scale.buffer).setUint32(48, 0);
    expect(
      new IsoBmffDurationReader(scale, scale.length).durationMs(),
    ).toBeNull();
    const unknown = isoBmffVideo(1000);
    new DataView(unknown.buffer).setUint32(52, 0xffffffff);
    expect(
      new IsoBmffDurationReader(unknown, unknown.length).durationMs(),
    ).toBeNull();
  });
  it('refuses a slower preferred movie playback rate', () => {
    const bytes = isoBmffVideo(20_000);
    new DataView(bytes.buffer).setInt32(56, 0x00008000);
    expect(
      new IsoBmffDurationReader(bytes, bytes.length).durationMs(),
    ).toBeNull();
  });
  it.each(['cmov', 'mvex', 'moof'])(
    'refuses compressed/fragmented metadata %s',
    (type) => {
      const bytes = isoBmffVideo(1000);
      bytes.set(
        [...type].map((value) => value.charCodeAt(0)),
        32,
      );
      expect(
        new IsoBmffDurationReader(bytes, bytes.length).durationMs(),
      ).toBeNull();
    },
  );
  it('refuses undersized and unsafe extended boxes without throwing', () => {
    const short = new Uint8Array(8);
    new DataView(short.buffer).setUint32(0, 4);
    expect(
      new IsoBmffDurationReader(short, short.length).durationMs(),
    ).toBeNull();
    const huge = new Uint8Array(16);
    new DataView(huge.buffer).setUint32(0, 1);
    new DataView(huge.buffer).setBigUint64(
      8,
      BigInt(Number.MAX_SAFE_INTEGER) + 1n,
    );
    expect(
      new IsoBmffDurationReader(huge, Number.MAX_SAFE_INTEGER).durationMs(),
    ).toBeNull();
  });
});
