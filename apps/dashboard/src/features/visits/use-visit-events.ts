'use client';

import { useEffect, useRef } from 'react';

/**
 * Live visit changes for the vendor (visits.md §6): the session's one relayed stream (`/api/vendor/orders/events`) also
 * carries `visit.changed` for `visit.booked`/`visit.cancelled`. Every event is a hint; `onChange` re-reads over HTTP.
 * It also fires on the stream's open and on focus (a reconnect may have missed one). When the stream is down the
 * caller's poll covers it.
 */
export function useVisitEvents(onChange: () => void): void {
  const latest = useRef(onChange);
  latest.current = onChange;
  useEffect(() => {
    let es: EventSource | null = new EventSource('/api/vendor/orders/events');
    const fire = () => latest.current();
    es.addEventListener('visit.changed', fire);
    es.addEventListener('realtime-down', () => {
      es?.close();
      es = null;
    });
    const visible = () => document.visibilityState === 'visible' && fire();
    document.addEventListener('visibilitychange', visible);
    return () => {
      es?.close();
      document.removeEventListener('visibilitychange', visible);
    };
  }, []);
}
