'use client';

import { useEffect, useRef } from 'react';
import type { OrdersPanel } from './backend';

/**
 * The order events of a panel session, as the browser consumes them (ORD-API-3's realtime): the one stream the
 * dashboard's server relays from the API's `/rt` socket, the same `/api/{panel}/orders/events` the board holds — one
 * connection per open screen, closed on unmount, never one per row.
 *
 * `onEvent` sees every `order.updated` hint: the order's id, or an empty hint when something may have been missed
 * (the stream's own open, a reconnect). A screen decides what concerns it; it always re-reads through its own
 * authorized routes. The EventSource reconnects on its own; if the session has ended it stays closed and the screen
 * simply stops updating — its next fetch says UNAUTHORIZED.
 */
export function useOrderEvents(panel: OrdersPanel, onEvent: (hint: { orderId?: string }) => void): void {
  const latest = useRef(onEvent);
  latest.current = onEvent;
  useEffect(() => {
    const es = new EventSource(`/api/${panel}/orders/events`);
    const onUpdated = (e: Event) => latest.current(JSON.parse((e as MessageEvent<string>).data) as { orderId?: string });
    es.addEventListener('order.updated', onUpdated);
    return () => es.close();
  }, [panel]);
}
