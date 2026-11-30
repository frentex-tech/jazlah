'use client';

import { useEffect, useRef } from 'react';
import type { OrdersPanel } from './backend';
import { streamFeed } from './feed';

/**
 * The order events of a panel session, as the browser consumes them (ORD-API-3's realtime): the one stream the
 * dashboard's server relays from the API's `/rt` socket, the same `/api/{panel}/orders/events` the board holds — one
 * connection per open screen, closed on unmount, never one per row.
 *
 * `onEvent` sees every `order.updated` hint: the order's id, or an empty hint when something may have been missed
 * (the stream's own open, a reconnect). A screen decides what concerns it; it always re-reads through its own
 * authorized routes. Unavailable streams close and use the same bounded HTTP fallback as the board.
 */
export function useOrderEvents(panel: OrdersPanel, onEvent: (hint: { orderId?: string }) => void): void {
  const latest = useRef(onEvent);
  latest.current = onEvent;
  useEffect(() => {
    const stop = streamFeed(panel).subscribe(
      (order) => latest.current({ orderId: order.id }),
      undefined,
      (hint) => latest.current('orderId' in hint ? hint : {}),
    );
    const resume = () => latest.current({});
    window.addEventListener('focus', resume);
    const visible = () => { if (document.visibilityState === 'visible') resume(); };
    document.addEventListener('visibilitychange', visible);
    return () => {
      stop();
      window.removeEventListener('focus', resume);
      document.removeEventListener('visibilitychange', visible);
    };
  }, [panel]);
}
