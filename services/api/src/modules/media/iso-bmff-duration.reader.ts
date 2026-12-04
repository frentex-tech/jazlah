import type { IsoBox } from './iso-box.type';
import { VIDEO_INSPECTION } from './video-inspection.constants';

/**
 * Reads complete, uncompressed fast-start MP4/QuickTime metadata from a bounded
 * prefix. Unknown/truncated/fragmented metadata fails closed. Movie, track and
 * media durations are all checked, using the longest and rounding up to a ms.
 * This validates container metadata, not the encoded audiovisual stream.
 * Reference: Apple QuickTime File Format movie/track/media header atoms;
 * https://developer.apple.com/documentation/quicktime-file-format/track_header_atom/duration
 * Fragmented movies are excluded: https://www.w3.org/TR/mse-byte-stream-format-isobmff/
 */
export class IsoBmffDurationReader {
  private readonly view: DataView;

  constructor(
    private readonly bytes: Uint8Array,
    private readonly objectSize: number,
  ) {
    this.view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  }

  durationMs(): number | null {
    if (
      !Number.isSafeInteger(this.objectSize) ||
      this.objectSize < 8 ||
      this.bytes.length > VIDEO_INSPECTION.maxPrefixBytes
    )
      return null;
    let at = 0;
    for (
      let count = 0;
      at < this.objectSize && count < VIDEO_INSPECTION.maxBoxes;
      count++
    ) {
      const box = this.boxAt(at, this.objectSize);
      if (
        box === null ||
        (at === 0 && box.type !== 'ftyp') ||
        box.type === 'moof'
      )
        return null;
      if (box.type === 'moov') return this.movieDuration(box);
      at = box.end;
    }
    return null;
  }

  private movieDuration(movie: IsoBox): number | null {
    const children = this.children(movie);
    if (
      children === null ||
      children.some((box) => box.type === 'cmov' || box.type === 'mvex')
    )
      return null;
    const headers = children.filter((box) => box.type === 'mvhd');
    const tracks = children.filter((box) => box.type === 'trak');
    if (headers.length !== 1 || tracks.length === 0) return null;
    const clock = this.clock(headers[0]);
    if (clock === null) return null;
    const rateAt =
      headers[0].payload + (this.bytes[headers[0].payload] === 0 ? 20 : 32);
    // A slower preferred playback rate could exceed the duration measured in movie time.
    if (
      rateAt + 4 > headers[0].end ||
      this.view.getInt32(rateAt) !== 0x00010000
    )
      return null;
    let longest = clock.durationMs;
    for (const track of tracks) {
      const parts = this.children(track);
      if (parts === null) return null;
      const headers = parts.filter((box) => box.type === 'tkhd');
      const media = parts.filter((box) => box.type === 'mdia');
      if (headers.length !== 1 || media.length !== 1) return null;
      const trackDuration = this.trackDuration(headers[0], clock.timescale);
      const mediaParts = this.children(media[0]);
      if (trackDuration === null || mediaParts === null) return null;
      const mediaHeaders = mediaParts.filter((box) => box.type === 'mdhd');
      if (mediaHeaders.length !== 1) return null;
      const mediaClock = this.clock(mediaHeaders[0]);
      if (mediaClock === null) return null;
      longest = Math.max(longest, trackDuration, mediaClock.durationMs);
      for (const edit of parts.filter((box) => box.type === 'edts')) {
        const duration = this.editDuration(edit, clock.timescale);
        if (duration === null) return null;
        longest = Math.max(longest, duration);
      }
    }
    return longest;
  }

  private clock(
    box: IsoBox,
  ): Readonly<{ timescale: number; durationMs: number }> | null {
    const version = this.bytes[box.payload];
    const size = version === 0 ? 20 : version === 1 ? 32 : null;
    if (size === null || box.payload + size > box.end) return null;
    const timescale = this.view.getUint32(
      box.payload + (version === 0 ? 12 : 20),
    );
    const duration =
      version === 0
        ? BigInt(this.view.getUint32(box.payload + 16))
        : this.view.getBigUint64(box.payload + 24);
    const durationMs = this.milliseconds(
      duration,
      timescale,
      version === 0 ? 0xffffffffn : 0xffffffffffffffffn,
    );
    return durationMs === null ? null : { timescale, durationMs };
  }

  private trackDuration(box: IsoBox, timescale: number): number | null {
    const version = this.bytes[box.payload];
    const size = version === 0 ? 24 : version === 1 ? 36 : null;
    if (size === null || box.payload + size > box.end) return null;
    const duration =
      version === 0
        ? BigInt(this.view.getUint32(box.payload + 20))
        : this.view.getBigUint64(box.payload + 28);
    return this.milliseconds(
      duration,
      timescale,
      version === 0 ? 0xffffffffn : 0xffffffffffffffffn,
    );
  }

  private editDuration(box: IsoBox, timescale: number): number | null {
    const children = this.children(box);
    if (
      children === null ||
      children.length !== 1 ||
      children[0].type !== 'elst'
    )
      return null;
    const list = children[0];
    const version = this.bytes[list.payload];
    const entrySize = version === 0 ? 12 : version === 1 ? 20 : null;
    if (entrySize === null || list.payload + 8 > list.end) return null;
    const count = this.view.getUint32(list.payload + 4);
    if (
      count === 0 ||
      count > VIDEO_INSPECTION.maxBoxes ||
      list.payload + 8 + count * entrySize !== list.end
    )
      return null;
    let total = 0n;
    for (let i = 0; i < count; i++) {
      const at = list.payload + 8 + i * entrySize;
      total +=
        version === 0
          ? BigInt(this.view.getUint32(at))
          : this.view.getBigUint64(at);
      // Only ordinary playback rate is supported; rate edits can change duration.
      if (
        this.view.getInt16(at + entrySize - 4) !== 1 ||
        this.view.getInt16(at + entrySize - 2) !== 0
      )
        return null;
    }
    return this.milliseconds(total, timescale, 0xffffffffffffffffn);
  }

  private milliseconds(
    duration: bigint,
    timescale: number,
    unknown: bigint,
  ): number | null {
    if (timescale === 0 || duration <= 0n || duration === unknown) return null;
    const milliseconds =
      (duration * 1000n + BigInt(timescale) - 1n) / BigInt(timescale);
    return milliseconds > BigInt(Number.MAX_SAFE_INTEGER)
      ? null
      : Number(milliseconds);
  }

  private children(parent: IsoBox): IsoBox[] | null {
    if (parent.end > this.bytes.length) return null;
    const result: IsoBox[] = [];
    for (let at = parent.payload; at < parent.end;) {
      if (result.length >= VIDEO_INSPECTION.maxBoxes) return null;
      const child = this.boxAt(at, parent.end);
      if (
        child === null ||
        child.type === 'cmov' ||
        child.type === 'mvex' ||
        child.type === 'moof'
      )
        return null;
      result.push(child);
      at = child.end;
    }
    return result;
  }

  private boxAt(at: number, parentEnd: number): IsoBox | null {
    if (at + 8 > this.bytes.length || at + 8 > parentEnd) return null;
    let size = this.view.getUint32(at);
    let header = 8;
    if (size === 1) {
      if (at + 16 > this.bytes.length || at + 16 > parentEnd) return null;
      const large = this.view.getBigUint64(at + 8);
      if (large > BigInt(Number.MAX_SAFE_INTEGER)) return null;
      size = Number(large);
      header = 16;
    } else if (size === 0) size = parentEnd - at;
    if (size < header || size > parentEnd - at) return null;
    const type = String.fromCharCode(...this.bytes.slice(at + 4, at + 8));
    return { type, payload: at + header, end: at + size };
  }
}
