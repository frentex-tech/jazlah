import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { queryOf } from '@/features/admin-vendors/schema';
import { withPanelSession } from '@/lib/auth/panel-session';
import { invalidBody, langOf } from '@/lib/route';
import { accessCookie } from '@/lib/session';
import { ordersBackend, type OrdersPanel } from './backend';
import { ORDER_ACTIONS } from './types';
import { FreshnessSchema, OrderQuerySchema, StartPreparingSchema, TransitionSchema } from './schema';

// The order routes shared by /api/admin/orders and /api/vendor/orders (ORD-DSH-1): same calls, the panel's session.
export type IdCtx = { params: Promise<{ id: string }> };
export const notFound = () => NextResponse.json({ code: 'NOT_FOUND' }, { status: 404 });
export const isId = (id: string) => z.string().uuid().safeParse(id).success;

export function listOrders(req: NextRequest, panel: OrdersPanel) {
  const parsed = OrderQuerySchema.safeParse(queryOf(req.nextUrl));
  return withPanelSession(req, panel, async (token) => (parsed.success ? ordersBackend().list(token, langOf(req), panel, parsed.data) : invalidBody(parsed.error)));
}

export async function getOrder(req: NextRequest, panel: OrdersPanel, { params }: IdCtx) {
  const { id } = await params;
  if (!isId(id)) return notFound();
  return withPanelSession(req, panel, (token) => ordersBackend().get(token, langOf(req), panel, id));
}

export async function transitionOrder(req: NextRequest, panel: OrdersPanel, { params }: IdCtx) {
  const { id } = await params;
  if (!isId(id)) return notFound();
  const parsed = TransitionSchema.safeParse(await req.json().catch(() => null));
  return withPanelSession(req, panel, async (token) => (parsed.success ? ordersBackend().transition(token, langOf(req), panel, id, parsed.data) : invalidBody(parsed.error)));
}

export async function saveFreshness(req: NextRequest, panel: OrdersPanel, { params }: IdCtx) {
  const { id } = await params;
  if (!isId(id)) return notFound();
  const body = FreshnessSchema.safeParse(await req.json().catch(() => null));
  return withPanelSession(req, panel, (token) => body.success
    ? ordersBackend().saveFreshness(token, langOf(req), panel, id, body.data)
    : Promise.resolve(invalidBody(body.error)));
}

export async function orderAction(req: NextRequest, panel: OrdersPanel, { params }: { params: Promise<{ id: string; action: string }> }) {
  const { id, action } = await params;
  const parsedAction = z.enum(ORDER_ACTIONS).safeParse(action);
  if (!isId(id) || !parsedAction.success) return notFound();
  const schema = parsedAction.data === 'start-preparing' ? StartPreparingSchema : z.object({}).strict();
  const parsed = schema.safeParse(await req.json().catch(() => null));
  return withPanelSession(req, panel, async (token) => {
    if (!parsed.success) return invalidBody(parsed.error);
    const backend = ordersBackend();
    const lang = langOf(req);
    const result = await backend.action(token, lang, panel, id, parsedAction.data, parsed.data);
    // Named admin actions are platform-scoped. Preserve the existing admin moves on partner orders.
    if (panel === 'admin' && !result.ok && result.code === 'NOT_FOUND' && parsedAction.data !== 'request-courier') {
      const targets = { accept: 'confirmed', 'start-preparing': 'preparing', 'mark-ready': 'ready', 'mark-collected': 'collected' } as const;
      return backend.transition(token, lang, panel, id, { to: targets[parsedAction.data], ...parsed.data });
    }
    return result;
  });
}

/**
 * Server-sent order events for the board (ORD-API-3's realtime, relayed from the API's `/rt` socket by
 * `socket-relay.ts` while the mock pushes its own). Reads only the access cookie: a missing or ended session gets 401
 * and the page keeps its list (the next list call refreshes the session). `order.created` carries the order's
 * summary as the board consumes it; `order.updated` carries the ids-only hint of a committed change, or `{}` when
 * something may have been missed (the stream's own open, or a socket reconnect): the page re-reads what it shows.
 * 404 when the backend cannot watch: the page then polls.
 */
export function orderEvents(req: NextRequest, panel: OrdersPanel) {
  const backend = ordersBackend();
  if (!backend.watch) return notFound();
  const token = req.cookies.get(accessCookie(panel))?.value;
  if (!token) return NextResponse.json({ code: 'UNAUTHORIZED' }, { status: 401 });
  const enc = new TextEncoder();
  let stop = () => {};
  const stream = new ReadableStream<Uint8Array>({
    start(ctl) {
      const send = (s: string) => {
        try {
          ctl.enqueue(enc.encode(s));
        } catch {
          stop();
        }
      };
      send(': connected\n\n');
      const off = backend.watch!(token, panel, {
        onOrder: (o) => send(`event: order.created\ndata: ${JSON.stringify(o)}\n\n`),
        onChanged: (hint) => send(`event: order.updated\ndata: ${JSON.stringify(hint ?? {})}\n\n`),
        onVisit: (hint) => send(`event: visit.changed\ndata: ${JSON.stringify(hint)}\n\n`),
        // The relay's socket cannot connect: tell the browser deterministically, then end
        // the stream — a plain close is not fatal for EventSource, which would reconnect.
        onUnavailable: () => {
          send('event: realtime-down\ndata: {}\n\n');
          stop();
          try {
            ctl.close();
          } catch {}
        },
      });
      // The startup gap: a change between the page's first read and this stream's first event is still caught.
      send('event: order.updated\ndata: {}\n\n');
      const ping = setInterval(() => send(': ping\n\n'), 25_000);
      stop = () => {
        off();
        clearInterval(ping);
      };
      req.signal.addEventListener('abort', () => {
        stop();
        try {
          ctl.close();
        } catch {}
      });
    },
    cancel: () => stop(),
  });
  return new NextResponse(stream, { headers: { 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-cache, no-transform', Connection: 'keep-alive' } });
}
