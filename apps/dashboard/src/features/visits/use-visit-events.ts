'use client';

import { useEffect, useRef } from 'react';
import { streamFeed, type OrdersFeed } from '@/features/orders/feed';

const EVERY_MS = 15_000;

/**
 * While the stream is down: re-read every 15 s, and after the second re-read (its panelFetch has refreshed the session)
 * let the stream try again, as the orders boards do.
 */
const pollVisits = (): OrdersFeed => ({
  subscribe(_onOrder, onPolled, onChanged) {
    let n = 0;
    const tick = () => {
      if (!document.hidden) onChanged?.({});
      // Counted while hidden too, so a background tab still gets its stream back.
      if (++n === 2) onPolled?.();
    };
    tick();
    const id = setInterval(tick, EVERY_MS);
    return () => clearInterval(id);
  },
});

/**
 * Live visit changes for the vendor (visits.md §6): the session's one relayed stream (`/api/vendor/orders/events`) also
 * carries `visit.changed` for `visit.booked`/`visit.cancelled`. Every event is a hint; `onChange` re-reads over HTTP. It
 * also fires on the stream's empty resync hint (its open and every reconnect) and when the tab comes back. When the
 * stream can't be held it polls, then tries the stream again (features/orders/feed.ts).
 */
export function useVisitEvents(onChange: () => void): void {
  const latest = useRef(onChange);
  latest.current = onChange;
  useEffect(() => {
    const fire = () => latest.current();
    const stop = streamFeed('vendor', pollVisits, { 'visit.changed': fire }).subscribe(
      () => {},
      undefined,
      (hint) => {
        if (Object.keys(hint).length === 0) fire(); // a resync: something may have been missed
      },
    );
    const visible = () => document.visibilityState === 'visible' && fire();
    document.addEventListener('visibilitychange', visible);
    return () => {
      stop();
      document.removeEventListener('visibilitychange', visible);
    };
  }, []);
}
