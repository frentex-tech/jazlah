/**
 * The realtime publishing port. A module reacts to its own committed domain events and
 * publishes a notification through this port — it never imports the gateway
 * (`DECISIONS.md`, "Realtime").
 *
 * Delivery is a hint, never a guarantee: a notification tells its recipient that an
 * order changed and it re-reads the order through its own authorized HTTP endpoint.
 * A lost notification is recovered by the recipient's next poll, reconnect refetch or
 * screen load. For that reason `emitTo` never throws: a broadcast failure is logged and
 * forgotten, so it can never turn a committed operation into an apparent failure (the
 * event bus also runs subscribers after the commit, outside the publisher's call).
 */
export interface Realtime {
  /** Broadcasts `payload` as `event` to one room. Returns once dispatched. */
  emitTo(room: string, event: string, payload: object): void;
}
