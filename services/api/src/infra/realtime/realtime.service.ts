import { Injectable, Logger } from '@nestjs/common';
import type { Namespace } from 'socket.io';
import { REALTIME_NAMESPACE } from './realtime.constants';
import type { Realtime } from './realtime.port';

/**
 * The only implementation of the realtime port: one socket.io namespace
 * (`/rt`), attached by the gateway once the adapter has created it. Until then —
 * only if an event arrives between the process start and the socket server being
 * ready — a notification is dropped with a warning, which is the documented
 * behaviour of a losable effect.
 */
@Injectable()
export class RealtimeService implements Realtime {
  private readonly logger = new Logger(RealtimeService.name);
  private namespace: Namespace | null = null;

  /** Called by the gateway in `afterInit`; the idempotent setter of a test double. */
  attach(namespace: Namespace): void {
    this.namespace = namespace;
  }

  emitTo(room: string, event: string, payload: object): void {
    if (this.namespace === null) {
      this.logger.warn(
        { room, event },
        `A ${REALTIME_NAMESPACE} notification was dropped: the socket server was not ready yet`,
      );
      return;
    }
    // Never throws into the caller: a broadcast failure is a lost hint, nothing more.
    try {
      this.namespace.to(room).emit(event, payload);
    } catch (error) {
      this.logger.error(
        { err: error, room, event },
        'A realtime broadcast failed; recipients recover by refetching',
      );
    }
  }
}
