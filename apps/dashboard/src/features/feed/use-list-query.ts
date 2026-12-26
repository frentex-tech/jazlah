'use client';

import { useSearchParams } from 'next/navigation';
import { useCallback, useEffect, useState } from 'react';
import { toLatin } from '@/lib/phone';
import { CURSOR, readQuery, type Valid, writeQuery } from './list-query';
import { Q_MAX } from './types';

/** A search as the API matches it: Latin digits, at most Q_MAX characters. */
export const searchOf = (s: string) => toLatin(s.trim()).slice(0, Q_MAX);

/**
 * A feed list's tab, filters and page in the URL query (P4U-2), so Back and a reload come back to the same view.
 * Written with `history.replaceState` (Next keeps `useSearchParams` in step, no server round trip and no history entry
 * per change); the search field is the caller's and lands here 300 ms after the last key, as before.
 */
export function useListQuery<T extends Record<string, string>>(defaults: T, valid?: Valid<T>) {
  const params = useSearchParams();
  const view = readQuery(params, defaults, valid);
  const cursors: (string | undefined)[] = [undefined, ...params.getAll(CURSOR)];
  // `defaults` is a fresh object each render; its values are what counts.
  const key = JSON.stringify(defaults);
  const write = useCallback((patch: Partial<T>, next?: string[]) => {
    const q = writeQuery(window.location.search, JSON.parse(key) as T, patch, next);
    if (q !== null) window.history.replaceState(null, '', `${window.location.pathname}${q ? `?${q}` : ''}`);
  }, [key]);
  const set = useCallback((patch: Partial<T>) => write(patch), [write]);
  const setCursors = useCallback((next: (string | undefined)[]) => write({}, next.filter((c): c is string => !!c)), [write]);
  return { view, set, cursors, setCursors };
}

/** The search field over the query's `q`: typed now, written to the query after 300 ms. */
export function useSearchField(q: string, set: (patch: { q: string }) => void) {
  const [search, setSearch] = useState(q);
  useEffect(() => {
    const id = setTimeout(() => set({ q: searchOf(search) }), 300);
    return () => clearTimeout(id);
  }, [search, set]);
  return [search, setSearch] as const;
}
