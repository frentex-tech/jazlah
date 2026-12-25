/**
 * The presence timings (`realtime-presence.service.ts`): a socket counts as live until
 * `socketTtlMs` after its last write, each process rewrites its live sockets every
 * `refreshMs`, and a room's sorted set expires `keyTtlSeconds` after its last write, so
 * a replica that dies stops counting within 90 s and leaves no key behind for long.
 */
export const REALTIME_PRESENCE_TIMINGS = {
  socketTtlMs: 90_000,
  refreshMs: 30_000,
  keyTtlSeconds: 120,
} as const;
