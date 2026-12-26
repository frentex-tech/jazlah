/**
 * Whether a room has an open socket on any API replica (chat.md §10: a chat push goes only
 * to a recipient with none). Counted in Redis from the gateway's connects and disconnects,
 * each socket with an expiry the gateway refreshes, so a replica that dies leaves no
 * socket counted for long. Fails open: when Redis can't answer it says "not connected",
 * because a duplicate push is better than a lost one.
 */
export interface RealtimePresence {
  /** True when at least one live socket is in `room` (`user:{id}`, `realtime-rooms.ts`). */
  isConnected(room: string): Promise<boolean>;
}
