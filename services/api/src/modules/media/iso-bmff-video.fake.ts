/** A deterministic fast-start ISO BMFF metadata fixture; no encoded audiovisual payload. */
export function isoBmffVideo(
  durationMs: number,
  options: {
    movieMs?: number;
    trackMs?: number;
    mediaMs?: number;
    version?: 0 | 1;
    brand?: string;
    timescale?: number;
  } = {},
): Uint8Array {
  const version = options.version ?? 0;
  const timescale = options.timescale ?? 1000;
  const movie = new Uint8Array(version === 0 ? 100 : 112);
  const track = new Uint8Array(version === 0 ? 84 : 96);
  const media = new Uint8Array(version === 0 ? 24 : 36);
  for (const data of [movie, track, media]) data[0] = version;
  const movieView = new DataView(movie.buffer);
  movieView.setInt32(version === 0 ? 20 : 32, 0x00010000);
  const trackView = new DataView(track.buffer);
  const mediaView = new DataView(media.buffer);
  const scaleAt = version === 0 ? 12 : 20;
  movieView.setUint32(scaleAt, timescale);
  mediaView.setUint32(scaleAt, timescale);
  const set = (view: DataView, offset: number, ms: number) => {
    const ticks = BigInt(Math.round((ms * timescale) / 1000));
    if (version === 0) view.setUint32(offset, Number(ticks));
    else view.setBigUint64(offset, ticks);
  };
  set(movieView, version === 0 ? 16 : 24, options.movieMs ?? durationMs);
  set(trackView, version === 0 ? 20 : 28, options.trackMs ?? durationMs);
  set(mediaView, version === 0 ? 16 : 24, options.mediaMs ?? durationMs);
  const ftyp = box(
    'ftyp',
    Uint8Array.from(
      [...`${options.brand ?? 'isom'}`, '\0', '\0', '\0', '\0', ...'isom'].map(
        (value) => value.charCodeAt(0),
      ),
    ),
  );
  const moov = box(
    'moov',
    join(
      box('mvhd', movie),
      box('trak', join(box('tkhd', track), box('mdia', box('mdhd', media)))),
    ),
  );
  return join(ftyp, moov, box('mdat', new Uint8Array()));
}

function box(type: string, payload: Uint8Array): Uint8Array {
  const result = new Uint8Array(8 + payload.length);
  new DataView(result.buffer).setUint32(0, result.length);
  result.set(
    [...type].map((value) => value.charCodeAt(0)),
    4,
  );
  result.set(payload, 8);
  return result;
}

function join(...items: Uint8Array[]): Uint8Array {
  return Uint8Array.from(items.flatMap((item) => [...item]));
}
