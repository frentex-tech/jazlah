# Registry: Realtime

One line per building block: name, path, purpose; the detail is in that file's doc comment. Listed by the index, `.claude/REGISTRY.md`. Paths are relative to `services/api/`.

- **Realtime port** — `src/infra/realtime/realtime.port.ts` + `src/infra/realtime/realtime.token.ts` — `Realtime.emitTo(room, event, payload)`, injected as `REALTIME`; what modules publish through, never the gateway.
- **Realtime gateway** — `src/infra/realtime/realtime.gateway.ts` — the `/rt` namespace: token/origin/vendor checks, token-derived room, disconnect at verified expiry, presence on connect and disconnect.
- **Realtime service** — `src/infra/realtime/realtime.service.ts` — the port's one implementation; publishes on the Redis channel `<REDIS_KEY_PREFIX>:realtime` and delivers what any process publishes to its own sockets; a failure is logged, never thrown.
- **Presence** — `src/infra/realtime/realtime-presence.port.ts` + `src/infra/realtime/realtime-presence.token.ts`, implemented by `src/infra/realtime/realtime-presence.service.ts` (timings `src/infra/realtime/realtime-presence.constants.ts`) — `RealtimePresence.isConnected(room)`, injected as `REALTIME_PRESENCE` (API and worker): whether a room has a live socket on any replica (chat pushes). Redis sorted set `<REDIS_KEY_PREFIX>:presence:<room>` (socket id → expiry ms, 90 s, refreshed every 30 s by each process, key EXPIRE 120 s), written by the gateway on connect and disconnect; fails open (false) when Redis errors.
- **Rooms** — `src/infra/realtime/realtime-rooms.ts` — the room each audience's token lands in (`user:{id}`, `vendor:{id}`, `kitchen:{id}`, `admin:orders`).
- **Events and namespace** — `src/infra/realtime/realtime.constants.ts` — `REALTIME_NAMESPACE`, the `order.created` / `order.updated` names, and the kitchen board's `kitchen.job.assigned` / `kitchen.job.updated` (room `kitchen:{kitchenId}`, KIT-API-2).
- **Realtime module** — `src/infra/realtime/realtime.module.ts` — global; works with several API replicas and the worker (publication through Redis, #438).
- **Order notifications** — `src/modules/orders/infrastructure/order-realtime-notifications.ts` — the committed `OrderPlacedEvent` / `OrderStatusChangedEvent` to rooms, ids and status only.
