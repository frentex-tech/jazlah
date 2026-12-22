export type CursorPage<T> = { items: T[]; nextCursor: string | null };

/**
 * Fetches every page of a cursor-paged list (50 per page) using the provided page fetcher.
 * Stops when `nextCursor` is null or after `maxPages` pages as a safety cap.
 */
export async function fetchAllPages<T>(
  url: string,
  fetchPage: (pageUrl: string) => Promise<CursorPage<T>>,
  maxPages = 50,
): Promise<T[]> {
  const out: T[] = [];
  let cursor: string | null = null;
  let pages = 0;
  do {
    const q = new URLSearchParams({ limit: '50', ...(cursor && { cursor }) });
    const p = await fetchPage(`${url}${url.includes('?') ? '&' : '?'}${q}`);
    out.push(...p.items);
    cursor = p.nextCursor;
    pages += 1;
  } while (cursor && pages < maxPages);
  return out;
}
