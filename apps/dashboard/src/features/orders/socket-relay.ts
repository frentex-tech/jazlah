import { io, type Socket } from 'socket.io-client';
import type { OrderChangeHint, OrdersBackend, OrdersPanel, OrdersWatch } from './backend';

/**
 * The server-side socket relay (ORD-API-3's realtime, `docs/frontend/orders.md`): the dashboard's server keeps ONE
 * socket.io connection to the API's `/rt` namespace per panel session (its staff access token — the same one
 * `withPanelSession` refreshes; the browser never holds a socket credential), and every open SSE stream of that
 * session shares it. The browser keeps its HTTP-only cookies and talks to `/api/{panel}/orders/events` only.
 *
 * A notification is a hint, never the order: `order.updated` is relayed as its ids-only payload, and `order.created`
 * is re-read through the session's own authorized route before it is pushed, so the browser receives exactly the
 * shapes it already consumes. Delivery is losable by design — a reconnect pushes an empty hint so every listener
 * refetches what it shows, and each stream also opens with one (the startup gap: a change between the page's first
 * read and the stream's first event is still caught).
 */
type Connection = { socket: Socket; listeners: Set<OrdersWatch>; connected: boolean };

const connections = new Map<string, Connection>();

const keyOf = (panel: OrdersPanel, token: string) => `${panel}:${token}`;

/** How long a socket may sit in "connecting" before the streams give up on it and the browsers poll. */
const STALL_MS = 10_000;

/** Ends the session's connection and every stream on it (the boards fall back to the poll). */
function end(key: string, socket: Socket) {
  const connection = connections.get(key);
  if (connection?.socket !== socket) return;
  connections.delete(key);
  connection.listeners.forEach((listener) => listener.onUnavailable?.());
  socket.disconnect();
}

/** One listener on the session's connection; the returned function ends it. */
export function watchOrders(
  backend: Pick<OrdersBackend, 'get'>,
  panel: OrdersPanel,
  token: string,
  sinks: OrdersWatch,
): () => void {
  const key = keyOf(panel, token);
  let connection = connections.get(key);
  if (!connection) {
    connection = { socket: connect(backend, panel, token), listeners: new Set(), connected: false };
    connections.set(key, connection);
  }
  connection.listeners.add(sinks);
  return () => {
    const current = connections.get(key);
    if (!current || !current.listeners.delete(sinks) || current.listeners.size > 0) return;
    current.socket.disconnect();
    connections.delete(key);
  };
}

/** The API's socket namespace, authenticated with the session's access token (never the URL). */
function connect(backend: Pick<OrdersBackend, 'get'>, panel: OrdersPanel, token: string): Socket {
  const key = keyOf(panel, token);
  const base = process.env.API_URL ?? 'http://localhost:3000';
  const socket = io(`${base}/rt`, { auth: { token }, transports: ['websocket'] });
  // A send that throws inside the transport fires no connect_error: the socket would stay in "connecting" for good and
  // hold the streams open with nothing on them (QA P5U-1). Past STALL_MS, say so and let the poll run.
  const stall = setTimeout(() => {
    if (connections.get(key)?.socket !== socket) return; // already ended
    console.warn(`realtime relay (${panel}): /rt not connected after ${STALL_MS / 1000} s, the browsers poll`);
    end(key, socket);
  }, STALL_MS);
  stall.unref();
  socket.once('connect', () => clearTimeout(stall));
  socket.on('connect', () => {
    const connection = connections.get(key);
    if (!connection) return;
    // Every connect — the first one included, which covers the startup gap between a
    // page's own read and this socket coming up — resyncs every listener.
    connection.listeners.forEach((listener) => listener.onChanged(undefined));
    connection.connected = true;
  });
  socket.on('order.created', (payload: { orderId: string }) => {
    void relayCreated(backend, key, panel, token, payload.orderId);
  });
  socket.on('order.updated', (payload: OrderChangeHint) => {
    connections.get(key)?.listeners.forEach((listener) => listener.onChanged(payload));
  });
  // The vendor's visit events share the session's socket (same `vendor:{id}` room); relayed as a bare hint.
  for (const event of ['visit.booked', 'visit.cancelled']) {
    socket.on(event, (payload: { bookingId?: string }) => {
      connections.get(key)?.listeners.forEach((listener) => listener.onVisit?.({ bookingId: payload?.bookingId }));
    });
  }
  socket.on('connect_error', (err: Error) => {
    // The one trace of a relay that can't reach /rt (the API's refusal reason or the transport error; never the token).
    console.warn(`realtime relay (${panel}): /rt unavailable: ${err.message}`);
    const connection = connections.get(key);
    // A socket that has never connected (an API without the gateway, or one that is
    // down) must not hold the streams: tell the routes, so the browsers poll.
    connection?.listeners.forEach((listener) => listener.onUnavailable?.());
  });
  socket.on('disconnect', (reason: string) => {
    const current = connections.get(key);
    if (current) current.connected = false;
    // A transport drop reconnects on its own, and the connect above resyncs the streams.
    if (reason !== 'io server disconnect') return;
    // The API refused this token — expired mid-session — and socket.io never reconnects
    // after the server ends the connection. End it and every stream of the session with
    // it: the boards fall back to the poll, whose own panelFetch refreshes the session,
    // and the next stream opens on the refreshed token.
    end(key, socket);
  });
  // The refusal paths above end the streams; whatever else happened is a transport
  // drop, which socket.io reconnects on its own and the connect above resyncs.
  return socket;
}

/**
 * Re-reads the new order through the session's own route, then pushes what the board announces and tints. A session
 * that may not read the order hears nothing, exactly as its own routes would answer.
 */
async function relayCreated(
  backend: Pick<OrdersBackend, 'get'>,
  key: string,
  panel: OrdersPanel,
  token: string,
  orderId: string,
): Promise<void> {
  const result = await backend.get(token, 'ar', panel, orderId);
  if (!result.ok) {
    if (result.status === 401 || result.status === 403) {
      connections.get(key)?.listeners.forEach((listener) => listener.onUnavailable?.());
    }
    return;
  }
  connections.get(key)?.listeners.forEach((listener) =>
    listener.onOrder({ id: result.data.id, number: result.data.number }),
  );
}
