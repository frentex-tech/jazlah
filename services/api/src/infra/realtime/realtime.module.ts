import { Global, Module } from '@nestjs/common';
import { RealtimePresenceService } from './realtime-presence.service';
import { REALTIME_PRESENCE } from './realtime-presence.token';
import { RealtimeService } from './realtime.service';
import { REALTIME } from './realtime.token';

/**
 * The realtime publishing port, global like the event bus: every module can publish
 * through it; only this folder knows the transport exists (`DECISIONS.md`,
 * "Realtime"). The gateway class lives here too, but it is NOT a provider of this
 * module: its handshake verifies the access token, so it needs the auth module's
 * `ACCESS_TOKEN_VERIFIER` binding, and infra may not import modules (R3). AppModule,
 * the entry that wires the whole application, registers the gateway in its own
 * providers where that binding is visible (`app.module.ts`).
 *
 * Each process has its own socket server; a notification reaches the sockets of every
 * process through Redis publish/subscribe (`realtime.service.ts`), so API replicas and
 * the worker can all publish. Presence (`realtime-presence.service.ts`) is shared the
 * same way, in Redis, so any process can ask whether a room has a socket anywhere. Domain events themselves stay in-process: the process
 * where the order changed runs the subscriber that publishes.
 */
@Global()
@Module({
  providers: [
    RealtimeService,
    { provide: REALTIME, useExisting: RealtimeService },
    RealtimePresenceService,
    { provide: REALTIME_PRESENCE, useExisting: RealtimePresenceService },
  ],
  // The service class itself too: the gateway (an AppModule provider, R3) attaches the
  // namespace to it in afterInit, which the REALTIME port alone cannot express. The
  // presence class likewise: the gateway records connects and disconnects on it, while
  // modules (and the worker, which has no gateway) only read through REALTIME_PRESENCE.
  exports: [
    REALTIME,
    RealtimeService,
    REALTIME_PRESENCE,
    RealtimePresenceService,
  ],
})
export class RealtimeModule {}
