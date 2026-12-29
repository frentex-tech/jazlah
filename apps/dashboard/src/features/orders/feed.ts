import { panelFetch } from '@/lib/panel-fetch';
import type { OrderChangeHint, OrdersPanel } from './backend';
import type { OrderStatus, OrderSummary, Page } from './types';

/** New orders for a board, pushed or polled: `subscribe` returns the unsubscribe. */
export type OrdersFeed = {
  /**
   * `onOrder` gets a placed order (the mock's summary, or the relay's id and number). `onPolled` (polling only) runs
   * after each successful poll. `onChanged`: a committed change elsewhere — the stream's ids-only hint, empty when
   * something may have been missed (a reconnect), or the order a poll found changed.
   */
  subscribe(
    onOrder: (o: Pick<OrderSummary, 'id' | 'number'>) => void,
    onPolled?: () => void,
    onChanged?: (hint: OrderChangeHint | OrderSummary) => void,
  ): () => void;
};

/**
 * Server-sent order events (ORD-API-3's realtime, relayed by the server from the API's `/rt` socket). The browser gives up
 * on a stream that answers non-200 on reconnect (an expired access cookie: 401), so the board then polls; the first
 * poll goes through panelFetch, which refreshes the session, and the stream is opened again. `order.updated` carries
 * an ids-only hint (empty: a missed-change resync), so the list reloads quietly under its own filters.
 */
export const streamFeed = (
  panel: OrdersPanel,
  poll: (p: OrdersPanel) => OrdersFeed = pollFeed,
  /** Other named events of the same stream (the vendor's `visit.changed`, visits.md §6). */
  extra: Record<string, () => void> = {},
): OrdersFeed => ({
  subscribe(onOrder, _onPolled, onChanged) {
    let stop = () => {};
    let polled = false;
    let disposed = false;
    const open = () => {
      if (disposed) return;
      const es = new EventSource(`/api/${panel}/orders/events`);
      let ended = false;
      // The one fallback path: close this stream for good (a plain server close is not
      // fatal for EventSource, which would reconnect on its own), then poll.
      const giveUp = () => {
        if (disposed || ended) return;
        ended = true;
        es.close();
        if (polled) return void (stop = poll(panel).subscribe(onOrder, undefined, onChanged)); // refused again: keep polling
        polled = true;
        stop = poll(panel).subscribe(
          (o) => onOrder(o),
          () => {
            stop();
            open(); // after a successful poll the stream is worth one more try (a refreshed session may hold it)
          },
          onChanged,
        );
      };
      es.addEventListener('order.created', (e) => onOrder(JSON.parse((e as MessageEvent<string>).data) as OrderSummary));
      es.addEventListener('order.updated', (e) => onChanged?.(JSON.parse((e as MessageEvent<string>).data) as OrderChangeHint));
      for (const [name, fire] of Object.entries(extra)) es.addEventListener(name, fire);
      // The relay says its socket cannot connect: deterministic, right before the stream ends.
      es.addEventListener('realtime-down', giveUp);
      es.addEventListener('error', () => {
        giveUp();
      });
      stop = () => es.close();
    };
    open();
    return () => {
      disposed = true;
      stop();
    };
  },
});

// The fallback, bounded: polls the first list page every 15 s while no stream can be held; each poll's own diff covers
// what a lost notification would have, and the stream reopens after a successful poll.
export const pollFeed = (panel: OrdersPanel, everyMs = 15_000): OrdersFeed => ({
  subscribe(onOrder, onPolled, onChanged) {
    let seen: Map<string, OrderStatus> | null = null;
    let stopped = false;
    let pending = false;
    const tick = async () => {
      if (stopped || pending) return;
      pending = true;
      const page = await panelFetch<Page<OrderSummary>>(panel, `/api/${panel}/orders`).catch(() => null);
      pending = false;
      if (stopped || !page) return;
      for (const o of seen ? page.items : []) {
        const was = seen!.get(o.id);
        if (was === undefined) onOrder(o);
      }
      onChanged?.({}); // includes details outside this first page and the initial fallback read
      seen = new Map([...(seen ?? []), ...page.items.map((o) => [o.id, o.status] as const)]);
      onPolled?.();
    };
    void tick();
    const id = setInterval(() => void tick(), everyMs);
    return () => {
      stopped = true;
      clearInterval(id);
    };
  },
});
